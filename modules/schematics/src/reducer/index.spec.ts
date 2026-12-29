import { UnitTestTree } from '@angular-devkit/schematics/testing';
import * as path from 'path';
import { Schema as ReducerOptions } from './schema';
import {
  createSourceSchematicTestRunner,
  type SourceSchematicTestRunner,
  getTestProjectPath,
  createReducers,
  createWorkspace,
  defaultWorkspaceOptions,
  defaultAppOptions,
} from '@ngrx/schematics-core/testing';

describe('Reducer Schematic', () => {
  let schematicRunner: SourceSchematicTestRunner;
  let baseTree: UnitTestTree;

  const defaultOptions: ReducerOptions = {
    name: 'foo',
    project: 'bar',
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
    appTree = createReducers(new UnitTestTree(baseTree.branch()));
  });

  it('should create one file', async () => {
    const tree = await schematicRunner.runSchematic(
      'reducer',
      defaultOptions,
      appTree
    );

    expect(
      tree.files.indexOf(`${projectPath}/src/app/foo.reducer.ts`)
    ).toBeGreaterThanOrEqual(0);
  });

  it('should create a reducer to specified project if provided', async () => {
    const options = {
      ...defaultOptions,
      project: 'baz',
      // 'baz' is an Angular library fixture (see createWorkspace()), which
      // has no root NgModule at all - skipImport makes that explicit rather
      // than relying on auto-detect failing to find one to wire into.
      skipImport: true,
    };

    const specifiedProjectPath = getTestProjectPath(defaultWorkspaceOptions, {
      ...defaultAppOptions,
      name: 'baz',
    });

    const tree = await schematicRunner.runSchematic(
      'reducer',
      options,
      appTree
    );
    const files = tree.files;
    expect(
      files.indexOf(`${specifiedProjectPath}/src/lib/foo.reducer.ts`)
    ).toBeGreaterThanOrEqual(0);
  });

  it('should create two files if spec is true', async () => {
    const options = {
      ...defaultOptions,
    };
    const tree = await schematicRunner.runSchematic(
      'reducer',
      options,
      appTree
    );

    expect(
      tree.files.indexOf(`${projectPath}/src/app/foo.reducer.spec.ts`)
    ).toBeGreaterThanOrEqual(0);
    expect(
      tree.files.indexOf(`${projectPath}/src/app/foo.reducer.ts`)
    ).toBeGreaterThanOrEqual(0);
  });

  it('should create a reducer', async () => {
    const tree = await schematicRunner.runSchematic(
      'reducer',
      defaultOptions,
      appTree
    );
    const fileContent = tree.readContent(
      `${projectPath}/src/app/foo.reducer.ts`
    );

    expect(fileContent).toMatchSnapshot();
  });

  it('should create and export a reducer in a feature', async () => {
    const tree = await schematicRunner.runSchematic(
      'reducer',
      { ...defaultOptions, feature: true },
      appTree
    );
    const fileContent = tree.readContent(
      `${projectPath}/src/app/foo.reducer.ts`
    );
    expect(fileContent).toMatchSnapshot();
  });

  it('should create and export a reducer in an api feature', async () => {
    const tree = await schematicRunner.runSchematic(
      'reducer',
      { ...defaultOptions, feature: true, api: true },
      appTree
    );
    const fileContent = tree.readContent(
      `${projectPath}/src/app/foo.reducer.ts`
    );

    expect(fileContent).toMatchSnapshot();
  });

  it('should import into a specified module', async () => {
    const options = { ...defaultOptions, module: 'app-module.ts' };

    const tree = await schematicRunner.runSchematic(
      'reducer',
      options,
      appTree
    );
    const appModule = tree.readContent(`${projectPath}/src/app/app-module.ts`);

    expect(appModule).toMatchSnapshot();
  });

  it('should create a reducers barrel file', async () => {
    const options = { ...defaultOptions, reducers: `reducers/index.ts` };

    const tree = await schematicRunner.runSchematic(
      'reducer',
      options,
      appTree
    );
    const reducers = tree.readContent(
      `${projectPath}/src/app/reducers/index.ts`
    );

    expect(reducers).toMatchSnapshot();
  });

  it('should group within a "reducers" folder if group is set', async () => {
    const tree = await schematicRunner.runSchematic(
      'reducer',
      {
        ...defaultOptions,
        group: true,
      },
      appTree
    );

    expect(
      tree.files.indexOf(`${projectPath}/src/app/reducers/foo.reducer.ts`)
    ).toBeGreaterThanOrEqual(0);

    expect(
      tree.readContent(`${projectPath}/src/app/reducers/foo.reducer.ts`)
    ).toMatchSnapshot();
  });

  it('should group and nest the reducer within a feature', async () => {
    const options = {
      ...defaultOptions,
      skipTests: true,
      group: true,
      flat: false,
      feature: true,
    };

    const tree = await schematicRunner.runSchematic(
      'reducer',
      options,
      appTree
    );
    const files = tree.files;
    expect(
      files.indexOf(`${projectPath}/src/app/reducers/foo/foo.reducer.ts`)
    ).toBeGreaterThanOrEqual(0);

    const content = tree.readContent(
      `${projectPath}/src/app/reducers/foo/foo.reducer.ts`
    );

    expect(content).toMatchSnapshot();
  });

  it('should create a reducer with prefix in an api feature', async () => {
    const tree = await schematicRunner.runSchematic(
      'reducer',
      { ...defaultOptions, feature: true, api: true, prefix: 'custom' },
      appTree
    );
    const fileContent = tree.readContent(
      `${projectPath}/src/app/foo.reducer.ts`
    );

    expect(fileContent).toMatchSnapshot();
  });

  it('should register the reducer from where it is created when nested and grouped', async () => {
    // The file goes to reducers/foo/, not the foo/reducers/ layout of the
    // entity schematic that schematics-core assumes by default.
    const tree = await schematicRunner.runSchematic(
      'reducer',
      {
        ...defaultOptions,
        module: 'app-module.ts',
        reducers: 'reducers/index.ts',
        flat: false,
        group: true,
        skipTests: true,
      },
      appTree
    );

    expect(tree.files).toContain(
      `${projectPath}/src/app/reducers/foo/foo.reducer.ts`
    );
    expect(tree.readContent(`${projectPath}/src/app/app-module.ts`)).toContain(
      "import * as fromFoo from './reducers/foo/foo.reducer';"
    );
    expect(
      tree.readContent(`${projectPath}/src/app/reducers/index.ts`)
    ).toContain("import * as fromFoo from './foo/foo.reducer';");
  });

  describe('without a module', () => {
    it('should register in the nearest NgModule', async () => {
      const tree = await schematicRunner.runSchematic(
        'reducer',
        defaultOptions,
        appTree
      );

      expect(
        tree.readContent(`${projectPath}/src/app/app-module.ts`)
      ).toContain("import * as fromFoo from './foo.reducer';");
    });

    it('should create the reducer in a standalone app, which has no NgModule', async () => {
      const standaloneProjectPath = getTestProjectPath(
        defaultWorkspaceOptions,
        { ...defaultAppOptions, name: 'bar-standalone' }
      );

      const tree = await schematicRunner.runSchematic(
        'reducer',
        { ...defaultOptions, project: 'bar-standalone' },
        appTree
      );

      expect(tree.files).toContain(
        `${standaloneProjectPath}/src/app/foo.reducer.ts`
      );
    });
  });

  it('should not import actions or on when not part of a feature', async () => {
    // The reducer schematic does not create the actions file; only the
    // feature schematic does.
    const tree = await schematicRunner.runSchematic(
      'reducer',
      defaultOptions,
      appTree
    );
    const content = tree.readContent(`${projectPath}/src/app/foo.reducer.ts`);

    expect(content).toContain("import { createReducer } from '@ngrx/store';");
    expect(content).not.toContain('.actions');
  });

  it('should fail with a validation error if the name is missing', async () => {
    await expect(
      schematicRunner.runSchematic('reducer', { project: 'bar' }, appTree)
    ).rejects.toThrow("must have required property 'name'");
  });
});
