import { UnitTestTree } from '@angular-devkit/schematics/testing';
import * as fs from 'fs';
import * as path from 'path';
import { Schema as ComponentStoreOptions } from '../component-store/schema';
import {
  createSourceSchematicTestRunner,
  type SourceSchematicTestRunner,
  createWorkspace,
  defaultAppOptions,
  defaultWorkspaceOptions,
  getTestProjectPath,
} from '@ngrx/schematics-core/testing';

describe('component-store', () => {
  let schematicRunner: SourceSchematicTestRunner;
  let baseTree: UnitTestTree;

  const defaultOptions: ComponentStoreOptions = {
    name: 'foo',
    project: 'bar',
    module: undefined,
    flat: false,
  };

  const projectPath = getTestProjectPath();

  let appTree: UnitTestTree;

  beforeAll(async () => {
    schematicRunner = await createSourceSchematicTestRunner(
      '@ngrx/schematics',
      path.join(process.cwd(), 'modules/schematics/collection.json')
    );
    baseTree = await createWorkspace(schematicRunner, appTree);
  });

  beforeEach(() => {
    appTree = new UnitTestTree(baseTree.branch());
  });

  it('should create an component store to specified project if provided', async () => {
    const options = {
      ...defaultOptions,
      project: 'baz',
    };

    const specifiedProjectPath = getTestProjectPath(defaultWorkspaceOptions, {
      ...defaultAppOptions,
      name: 'baz',
    });

    const tree = await schematicRunner.runSchematic('cs', options, appTree);
    const files = tree.files;
    expect(
      files.indexOf(`${specifiedProjectPath}/src/lib/foo/foo.store.spec.ts`)
    ).toBeGreaterThanOrEqual(0);
    expect(
      files.indexOf(`${specifiedProjectPath}/src/lib/foo/foo.store.ts`)
    ).toBeGreaterThanOrEqual(0);
  });

  it('should create an component store with a spec file', async () => {
    const options = { ...defaultOptions };

    const tree = await schematicRunner.runSchematic(
      'component-store',
      options,
      appTree
    );
    const files = tree.files;
    expect(
      files.indexOf(`${projectPath}/src/app/foo/foo.store.spec.ts`)
    ).toBeGreaterThanOrEqual(0);
    expect(
      files.indexOf(`${projectPath}/src/app/foo/foo.store.ts`)
    ).toBeGreaterThanOrEqual(0);
  });

  it('should not be provided into the module by default', async () => {
    const options = { ...defaultOptions };

    const tree = await schematicRunner.runSchematic(
      'component-store',
      options,
      appTree
    );
    const content = tree.readContent(`${projectPath}/src/app/app-module.ts`);
    expect(content).not.toMatch(/FooStore/i);
    expect(content).toMatchSnapshot();
  });

  it('should import into a specified module when the module provided', async () => {
    const options = { ...defaultOptions, module: 'app-module.ts' };

    const tree = await schematicRunner.runSchematic(
      'component-store',
      options,
      appTree
    );
    const content = tree.readContent(`${projectPath}/src/app/app-module.ts`);

    expect(content).toMatch(/FooStore/i);
    expect(content).toMatchSnapshot();
  });

  it('should fail if specified module does not exist', async () => {
    const options = { ...defaultOptions, module: 'app-moduleXXX.ts' };

    await expect(
      schematicRunner.runSchematic('component-store', options, appTree)
    ).rejects.toThrow(
      `Specified module path ${projectPath}/src/app/app-moduleXXX.ts does not exist`
    );
  });

  it('should respect the skipTests flag', async () => {
    const options = { ...defaultOptions, skipTests: true };

    const tree = await schematicRunner.runSchematic(
      'component-store',
      options,
      appTree
    );
    const files = tree.files;
    expect(
      files.indexOf(`${projectPath}/src/app/foo/foo.store.ts`)
    ).toBeGreaterThanOrEqual(0);
    expect(
      files.indexOf(`${projectPath}/src/app/foo/foo.store.spec.ts`)
    ).toEqual(-1);
  });

  it('should register the component store in the provided component', async () => {
    const options = { ...defaultOptions, component: 'app.ts' };

    const tree = await schematicRunner.runSchematic(
      'component-store',
      options,
      appTree
    );
    const content = tree.readContent(`${projectPath}/src/app/app.ts`);

    expect(content).toMatch(/FooStore/i);
    expect(content).toMatchSnapshot();
  });

  it('should fail if specified component does not exist', async () => {
    const options = { ...defaultOptions, component: 'appnotexist.ts' };

    await expect(
      schematicRunner.runSchematic('component-store', options, appTree)
    ).rejects.toThrow(
      `Specified component path ${projectPath}/src/app/appnotexist.ts does not exist`
    );
  });

  it('should create the component store', async () => {
    const tree = await schematicRunner.runSchematic(
      'component-store',
      defaultOptions,
      appTree
    );
    const content = tree
      .readContent(`${projectPath}/src/app/foo/foo.store.ts`)
      .replace(/\r\n/g, '\n');

    expect(content).toContain('export interface FooState {}\n');
    expect(content).toContain(
      'export class FooStore extends ComponentStore<FooState> {'
    );
    expect(content).toMatchSnapshot();
  });

  it('should fail with a validation error if the name is missing', async () => {
    await expect(
      schematicRunner.runSchematic(
        'component-store',
        { project: 'bar' },
        appTree
      )
    ).rejects.toThrow("must have required property 'name'");
  });

  it('should not give two options the same alias', () => {
    // The CLI merges options that share an alias: `--component x.ts` would
    // also set `module`, and the reverse.
    const schema = JSON.parse(
      fs.readFileSync(path.join(__dirname, 'schema.json'), 'utf8')
    ) as {
      properties: Record<string, { alias?: string; aliases?: string[] }>;
    };
    const aliases = Object.values(schema.properties).flatMap(
      ({ alias, aliases = [] }) => (alias ? [alias, ...aliases] : aliases)
    );

    expect(aliases).toEqual([...new Set(aliases)]);
  });

  it('should inject the component store correctly into the spec', async () => {
    const options = { ...defaultOptions };
    const tree = await schematicRunner.runSchematic(
      'component-store',
      options,
      appTree
    );
    const content = tree.readContent(
      `${projectPath}/src/app/foo/foo.store.spec.ts`
    );

    expect(content).toMatch(/FooStore/i);
    expect(content).toMatchSnapshot();
  });
});
