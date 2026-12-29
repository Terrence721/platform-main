import { UnitTestTree } from '@angular-devkit/schematics/testing';
import * as path from 'path';
import { Schema as EntityOptions } from './schema';
import {
  createSourceSchematicTestRunner,
  type SourceSchematicTestRunner,
  getTestProjectPath,
  createWorkspace,
  defaultWorkspaceOptions,
  defaultAppOptions,
} from '@ngrx/schematics-core/testing';

describe('Entity Schematic', () => {
  let schematicRunner: SourceSchematicTestRunner;
  let baseTree: UnitTestTree;

  const defaultOptions: EntityOptions = {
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
    appTree = new UnitTestTree(baseTree.branch());
  });

  it('should create 3 files', async () => {
    const tree = await schematicRunner.runSchematic(
      'entity',
      defaultOptions,
      appTree
    );

    expect(
      tree.files.indexOf(`${projectPath}/src/app/foo.actions.ts`)
    ).toBeGreaterThanOrEqual(0);
    expect(
      tree.files.indexOf(`${projectPath}/src/app/foo.model.ts`)
    ).toBeGreaterThanOrEqual(0);
    expect(
      tree.files.indexOf(`${projectPath}/src/app/foo.reducer.ts`)
    ).toBeGreaterThanOrEqual(0);

    expect(
      tree.readContent(`${projectPath}/src/app/foo.actions.ts`)
    ).toMatchSnapshot();
    expect(
      tree.readContent(`${projectPath}/src/app/foo.model.ts`)
    ).toMatchSnapshot();
    expect(
      tree.readContent(`${projectPath}/src/app/foo.reducer.ts`)
    ).toMatchSnapshot();
  });

  it('should create 3 files of an entity to specified project if provided', async () => {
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

    const tree = await schematicRunner.runSchematic('entity', options, appTree);
    const files = tree.files;
    expect(
      files.indexOf(`${specifiedProjectPath}/src/lib/foo.actions.ts`)
    ).toBeGreaterThanOrEqual(0);
    expect(
      files.indexOf(`${specifiedProjectPath}/src/lib/foo.model.ts`)
    ).toBeGreaterThanOrEqual(0);
    expect(
      files.indexOf(`${specifiedProjectPath}/src/lib/foo.reducer.ts`)
    ).toBeGreaterThanOrEqual(0);

    expect(
      tree.readContent(`${projectPath}/src/lib/foo.actions.ts`)
    ).toMatchSnapshot();
    expect(
      tree.readContent(`${projectPath}/src/lib/foo.model.ts`)
    ).toMatchSnapshot();
    expect(
      tree.readContent(`${projectPath}/src/lib/foo.reducer.ts`)
    ).toMatchSnapshot();
  });

  it('should create a folder if flat is false', async () => {
    const tree = await schematicRunner.runSchematic(
      'entity',
      {
        ...defaultOptions,
        flat: false,
      },
      appTree
    );
    expect(
      tree.files.indexOf(`${projectPath}/src/app/foo/foo.actions.ts`)
    ).toBeGreaterThanOrEqual(0);
    expect(
      tree.files.indexOf(`${projectPath}/src/app/foo/foo.model.ts`)
    ).toBeGreaterThanOrEqual(0);
    expect(
      tree.files.indexOf(`${projectPath}/src/app/foo/foo.reducer.ts`)
    ).toBeGreaterThanOrEqual(0);
  });

  it('should create 4 files if spec is true', async () => {
    const options = {
      ...defaultOptions,
    };
    const tree = await schematicRunner.runSchematic('entity', options, appTree);

    expect(
      tree.files.indexOf(`${projectPath}/src/app/foo.actions.ts`)
    ).toBeGreaterThanOrEqual(0);
    expect(
      tree.files.indexOf(`${projectPath}/src/app/foo.model.ts`)
    ).toBeGreaterThanOrEqual(0);
    expect(
      tree.files.indexOf(`${projectPath}/src/app/foo.reducer.ts`)
    ).toBeGreaterThanOrEqual(0);
    expect(
      tree.files.indexOf(`${projectPath}/src/app/foo.reducer.spec.ts`)
    ).toBeGreaterThanOrEqual(0);
  });

  it('should import into a specified module', async () => {
    const options = { ...defaultOptions, module: 'app-module.ts' };

    const tree = await schematicRunner.runSchematic('entity', options, appTree);
    const content = tree.readContent(`${projectPath}/src/app/app-module.ts`);

    expect(content).toMatchSnapshot();
  });

  describe('without a module', () => {
    it('should register in the nearest NgModule', async () => {
      const tree = await schematicRunner.runSchematic(
        'entity',
        defaultOptions,
        appTree
      );

      expect(
        tree.readContent(`${projectPath}/src/app/app-module.ts`)
      ).toContain(
        'StoreModule.forFeature(fromFoo.foosFeatureKey, fromFoo.reducer)'
      );
    });

    it('should create the files in a standalone app, which has no NgModule', async () => {
      const standaloneProjectPath = getTestProjectPath(
        defaultWorkspaceOptions,
        { ...defaultAppOptions, name: 'bar-standalone' }
      );

      const tree = await schematicRunner.runSchematic(
        'entity',
        { ...defaultOptions, project: 'bar-standalone' },
        appTree
      );

      expect(tree.files).toEqual(
        expect.arrayContaining([
          `${standaloneProjectPath}/src/app/foo.actions.ts`,
          `${standaloneProjectPath}/src/app/foo.model.ts`,
          `${standaloneProjectPath}/src/app/foo.reducer.ts`,
          `${standaloneProjectPath}/src/app/foo.reducer.spec.ts`,
        ])
      );
    });
  });

  it('should fail if the specified module does not exist', async () => {
    await expect(
      schematicRunner.runSchematic(
        'entity',
        { ...defaultOptions, module: 'app.moduleXXX.ts' },
        appTree
      )
    ).rejects.toThrow(
      `Specified module path ${projectPath}/src/app/app.moduleXXX.ts does not exist`
    );
  });

  it('should fail with a validation error if the name is missing', async () => {
    await expect(
      schematicRunner.runSchematic('entity', { project: 'bar' }, appTree)
    ).rejects.toThrow("must have required property 'name'");
  });
  it('should create all files of an entity within grouped and nested folders', async () => {
    const options = { ...defaultOptions, flat: false, group: true };

    const tree = await schematicRunner.runSchematic('entity', options, appTree);
    const files = tree.files;

    expect(
      files.indexOf(`${projectPath}/src/app/foo/actions/foo.actions.ts`)
    ).toBeGreaterThanOrEqual(0);
    expect(
      files.indexOf(`${projectPath}/src/app/foo/models/foo.model.ts`)
    ).toBeGreaterThanOrEqual(0);
    expect(
      files.indexOf(`${projectPath}/src/app/foo/reducers/foo.reducer.ts`)
    ).toBeGreaterThanOrEqual(0);
    expect(
      files.indexOf(`${projectPath}/src/app/foo/reducers/foo.reducer.spec.ts`)
    ).toBeGreaterThanOrEqual(0);

    expect(
      tree.readContent(`${projectPath}/src/app/foo/actions/foo.actions.ts`)
    ).toMatchSnapshot();
    expect(
      tree.readContent(`${projectPath}/src/app/foo/models/foo.model.ts`)
    ).toMatchSnapshot();
    expect(
      tree.readContent(`${projectPath}/src/app/foo/reducers/foo.reducer.ts`)
    ).toMatchSnapshot();
    expect(
      tree.readContent(
        `${projectPath}/src/app/foo/reducers/foo.reducer.spec.ts`
      )
    ).toMatchSnapshot();
  });

  it('should create all files of an entity within grouped folders if group is set', async () => {
    const options = { ...defaultOptions, group: true };

    const tree = await schematicRunner.runSchematic('entity', options, appTree);
    const files = tree.files;

    expect(
      files.indexOf(`${projectPath}/src/app/actions/foo.actions.ts`)
    ).toBeGreaterThanOrEqual(0);
    expect(
      files.indexOf(`${projectPath}/src/app/models/foo.model.ts`)
    ).toBeGreaterThanOrEqual(0);
    expect(
      files.indexOf(`${projectPath}/src/app/reducers/foo.reducer.ts`)
    ).toBeGreaterThanOrEqual(0);
    expect(
      files.indexOf(`${projectPath}/src/app/reducers/foo.reducer.spec.ts`)
    ).toBeGreaterThanOrEqual(0);

    expect(
      tree.readContent(`${projectPath}/src/app/actions/foo.actions.ts`)
    ).toMatchSnapshot();
    expect(
      tree.readContent(`${projectPath}/src/app/models/foo.model.ts`)
    ).toMatchSnapshot();
    expect(
      tree.readContent(`${projectPath}/src/app/reducers/foo.reducer.ts`)
    ).toMatchSnapshot();
    expect(
      tree.readContent(`${projectPath}/src/app/reducers/foo.reducer.spec.ts`)
    ).toMatchSnapshot();
  });

  it('should update the state to plural', async () => {
    const options = {
      ...defaultOptions,
      name: 'user',
      reducers: 'reducers/index.ts',
    };

    const _reducerTree = await schematicRunner.runSchematic(
      'store',
      options,
      appTree
    );
    const tree = await schematicRunner.runSchematic('entity', options, appTree);
    const files = tree.files;
    expect(
      files.indexOf(`${projectPath}/src/app/user.actions.ts`)
    ).toBeGreaterThanOrEqual(0);
    expect(
      files.indexOf(`${projectPath}/src/app/user.model.ts`)
    ).toBeGreaterThanOrEqual(0);
    expect(
      files.indexOf(`${projectPath}/src/app/user.reducer.ts`)
    ).toBeGreaterThanOrEqual(0);
    expect(
      files.indexOf(`${projectPath}/src/app/user.reducer.spec.ts`)
    ).toBeGreaterThanOrEqual(0);

    expect(
      tree.readContent(`${projectPath}/src/app/user.actions.ts`)
    ).toMatchSnapshot();
    expect(
      tree.readContent(`${projectPath}/src/app/user.model.ts`)
    ).toMatchSnapshot();
    expect(
      tree.readContent(`${projectPath}/src/app/user.reducer.ts`)
    ).toMatchSnapshot();
    expect(
      tree.readContent(`${projectPath}/src/app/user.reducer.spec.ts`)
    ).toMatchSnapshot();
    expect(
      tree.readContent(`${projectPath}/src/app/reducers/index.ts`)
    ).toMatchSnapshot();
  });
});
