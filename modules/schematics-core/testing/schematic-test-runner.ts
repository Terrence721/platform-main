import * as fs from 'node:fs';
import * as path from 'node:path';
import { pathToFileURL } from 'node:url';

import { logging, schema } from '@angular-devkit/core';
import {
  SchematicEngine,
  HostTree,
  callRule,
  formats,
  Tree,
} from '@angular-devkit/schematics';
import type {
  Rule,
  RuleFactory,
  SchematicContext,
  TaskConfiguration,
} from '@angular-devkit/schematics';
import { UnitTestTree } from '@angular-devkit/schematics/testing';
import { BuiltinTaskExecutor } from '@angular-devkit/schematics/tasks/node';
import {
  NodeModulesTestEngineHost,
  validateOptionsWithSchema,
} from '@angular-devkit/schematics/tools';
import type { FileSystemCollectionDesc } from '@angular-devkit/schematics/tools';
import { lastValueFrom, of, type Observable } from 'rxjs';

/**
 * A test runner that loads schematics straight from the source manifests and
 * TypeScript factories, with no build step in between.
 *
 * `@angular-devkit/schematics` resolves each factory through `require`, which
 * cannot load the `.ts` sources in this repo. We sidestep that by pre-loading
 * every factory a manifest references (via Vite's dynamic `import()`, which
 * transforms the TypeScript on the fly) and handing those functions back from
 * a host that otherwise behaves exactly like `NodeModulesTestEngineHost`.
 * Factories that live outside the source tree - external collections such as
 * `@schematics/angular`, or any compiled `@ngrx/*` package - fall through to
 * the built-in `require`-based resolution untouched.
 *
 * @param collectionName The collection name to register (e.g. `@ngrx/store`).
 * @param sourceManifestPath A source `collection.json` / `migration.json` path,
 *   relative to the process cwd.
 */
export async function createSourceSchematicTestRunner(
  collectionName: string,
  sourceManifestPath: string,
): Promise<SourceSchematicTestRunner> {
  const manifestPath = path.resolve(sourceManifestPath);
  const collectionDir = path.dirname(manifestPath);

  // Pre-load the source factories up front: the engine builds schematic
  // descriptions synchronously, so the `.ts` import (which is async under
  // Vite) has to complete before the runner is handed out.
  const manifest = JSON.parse(fs.readFileSync(manifestPath, 'utf-8')) as {
    schematics?: Record<string, { factory?: string }>;
  };
  const factories = new Map<string, RuleFactory<{}>>();
  for (const entry of Object.values(manifest.schematics ?? {})) {
    if (entry?.factory) {
      await preloadFactory(collectionDir, entry.factory, factories);
    }
  }

  const engineHost = new SourceTestEngineHost([collectionDir], factories);
  engineHost.registerCollection(collectionName, manifestPath);

  const engine = new SchematicEngine(engineHost);
  const registry = new schema.CoreSchemaRegistry(formats.standardFormats);
  registry.addPostTransform(schema.transforms.addUndefinedDefaults);
  engineHost.registerOptionsTransform(validateOptionsWithSchema(registry));
  engineHost.registerTaskExecutor(BuiltinTaskExecutor.NodePackage);
  engineHost.registerTaskExecutor(BuiltinTaskExecutor.RepositoryInitializer);
  engineHost.registerTaskExecutor(BuiltinTaskExecutor.RunSchematic);

  return new SourceSchematicTestRunner(collectionName, engineHost, engine);
}

async function preloadFactory(
  collectionDir: string,
  factoryRef: string,
  cache: Map<string, RuleFactory<{}>>,
): Promise<void> {
  const file = resolveFactoryFile(factoryRef, collectionDir);
  if (!file || cache.has(file)) {
    return;
  }
  const mod = (await import(
    pathToFileURL(file).href
  )) as { default?: unknown };
  if (typeof mod.default !== 'function') {
    throw new Error(`Factory file ${file} does not default-export a factory.`);
  }
  cache.set(file, mod.default as RuleFactory<{}>);
}

/**
 * Resolve a manifest factory reference to a concrete source `.ts` file, trying
 * the reference as-is, with a `.ts` extension, and as a directory's
 * `index.ts`. Returns `null` when the reference is not a TypeScript source
 * (external or compiled factory), which leaves it to `require`.
 */
function resolveFactoryFile(
  factoryRef: string,
  collectionDir: string,
): string | null {
  const candidates = [
    path.join(collectionDir, factoryRef),
    path.join(collectionDir, `${factoryRef}.ts`),
    path.join(collectionDir, factoryRef, 'index.ts'),
  ];
  for (const candidate of candidates) {
    if (fs.existsSync(candidate) && fs.statSync(candidate).isFile()) {
      return candidate;
    }
  }
  return null;
}

/**
 * `NodeModulesTestEngineHost` that serves pre-loaded source factories. Only
 * `_resolveReferenceString` is overridden, and only for references that
 * resolve to a pre-loaded source file; every other reference delegates to the
 * built-in host so external and compiled collections keep working.
 */
class SourceTestEngineHost extends NodeModulesTestEngineHost {
  private readonly _factories: Map<string, RuleFactory<{}>>;

  constructor(
    basePaths: string[],
    factories: Map<string, RuleFactory<{}>>,
  ) {
    super(basePaths);
    this._factories = factories;
  }

  protected override _resolveReferenceString(
    refString: string,
    parentPath: string,
    collectionDescription?: FileSystemCollectionDesc,
  ): { ref: RuleFactory<{}>; path: string } | null {
    const file = resolveFactoryFile(refString, parentPath);
    const factory = file ? this._factories.get(file) : undefined;
    if (factory) {
      // Mirror the base host's `path` computation so `schematic.path` lines up
      // with what the built-in host would report for the same reference.
      const maybePath = path.join(parentPath, refString);
      const resolvedPath =
        fs.existsSync(maybePath) && fs.statSync(maybePath).isDirectory()
          ? maybePath
          : path.dirname(maybePath);
      return { ref: factory, path: resolvedPath };
    }
    return super._resolveReferenceString(refString, parentPath, collectionDescription);
  }
}

/**
 * Same public surface as `SchematicTestRunner` (from
 * `@angular-devkit/schematics/testing`), backed by a source-aware host instead
 * of the `require`-based one. Specs can call `runSchematic`,
 * `runExternalSchematic`, `callRule` and read `logger` / `tasks` as before.
 */
export class SourceSchematicTestRunner {
  private readonly _engineHost: NodeModulesTestEngineHost;
  private readonly _engine: SchematicEngine;
  private readonly _collection: ReturnType<SchematicEngine['createCollection']>;
  private readonly _logger: logging.Logger;

  constructor(
    collectionName: string,
    engineHost: NodeModulesTestEngineHost,
    engine: SchematicEngine,
  ) {
    this._engineHost = engineHost;
    this._engine = engine;
    this._collection = engine.createCollection(collectionName);
    this._logger = new logging.Logger('test');
  }

  get engine(): SchematicEngine {
    return this._engine;
  }

  get logger(): logging.Logger {
    return this._logger;
  }

  get tasks(): TaskConfiguration[] {
    return [...this._engineHost.tasks];
  }

  registerCollection(collectionName: string, collectionPath: string): void {
    this._engineHost.registerCollection(collectionName, collectionPath);
  }

  async runSchematic<S extends object>(
    schematicName: string,
    opts?: S,
    tree?: Tree,
  ): Promise<UnitTestTree> {
    const schematic = this._collection.createSchematic(schematicName, true);
    const host = of(tree || new HostTree());
    this._engineHost.clearTasks();
    const newTree = await lastValueFrom(
      schematic.call(opts || ({} as S), host, { logger: this._logger }),
    );
    return new UnitTestTree(newTree);
  }

  async runExternalSchematic<S extends object>(
    collectionName: string,
    schematicName: string,
    opts?: S,
    tree?: Tree,
  ): Promise<UnitTestTree> {
    const externalCollection = this._engine.createCollection(collectionName);
    const schematic = externalCollection.createSchematic(schematicName, true);
    const host = of(tree || new HostTree());
    this._engineHost.clearTasks();
    const newTree = await lastValueFrom(
      schematic.call(opts || ({} as S), host, { logger: this._logger }),
    );
    return new UnitTestTree(newTree);
  }

  callRule(
    rule: Rule,
    tree: Tree,
    parentContext?: Partial<SchematicContext>,
  ): Observable<Tree> {
    const context = this._engine.createContext({}, parentContext);
    return callRule(rule, of(tree), context);
  }
}
