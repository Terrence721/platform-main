import type { Tree } from '@angular-devkit/schematics';
import { UnitTestTree } from '@angular-devkit/schematics/testing';

/**
 * The runner surface `createWorkspace` needs: the external-schematic entry
 * point. Both the built-in `SchematicTestRunner` and the source-mode
 * `SourceSchematicTestRunner` satisfy it.
 */
export interface ExternalSchematicRunner {
  runExternalSchematic<S extends object>(
    collectionName: string,
    schematicName: string,
    opts?: S,
    tree?: Tree
  ): Promise<UnitTestTree>;
}

export const defaultWorkspaceOptions = {
  name: 'workspace',
  newProjectRoot: 'projects',
  version: '6.0.0',
};

export const defaultAppOptions = {
  name: 'bar',
  inlineStyle: false,
  inlineTemplate: false,
  viewEncapsulation: 'Emulated',
  routing: false,
  style: 'css',
  skipTests: false,
  standalone: false,
};

const defaultLibOptions = {
  name: 'baz',
};

export function getTestProjectPath(
  workspaceOptions: any = defaultWorkspaceOptions,
  appOptions: any = defaultAppOptions
) {
  return `/${workspaceOptions.newProjectRoot}/${appOptions.name}`;
}

export async function createWorkspace(
  schematicRunner: ExternalSchematicRunner,
  appTree: UnitTestTree,
  workspaceOptions = defaultWorkspaceOptions,
  appOptions = defaultAppOptions,
  libOptions = defaultLibOptions
) {
  appTree = await schematicRunner.runExternalSchematic(
    '@schematics/angular',
    'workspace',
    workspaceOptions
  );

  appTree = await schematicRunner.runExternalSchematic(
    '@schematics/angular',
    'application',
    { ...appOptions, standalone: false },
    appTree
  );

  appTree = await schematicRunner.runExternalSchematic(
    '@schematics/angular',
    'application',
    { ...appOptions, name: 'bar-standalone', standalone: true },
    appTree
  );

  appTree = await schematicRunner.runExternalSchematic(
    '@schematics/angular',
    'library',
    libOptions,
    appTree
  );

  return appTree;
}
