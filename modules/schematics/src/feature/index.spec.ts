import { UnitTestTree } from '@angular-devkit/schematics/testing';
import * as path from 'path';
import { Schema as FeatureOptions } from './schema';
import {
  createSourceSchematicTestRunner,
  type SourceSchematicTestRunner,
  getTestProjectPath,
  createWorkspace,
  defaultWorkspaceOptions,
  defaultAppOptions,
} from '@ngrx/schematics-core/testing';

describe('Feature Schematic', () => {
  let schematicRunner: SourceSchematicTestRunner;
  let baseTree: UnitTestTree;

  const defaultOptions: FeatureOptions = {
    name: 'foo',
    project: 'bar',
    module: '',
    group: false,
    entity: false,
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

  it('should create all files of a feature', async () => {
    const options = { ...defaultOptions };

    const tree = await schematicRunner.runSchematic(
      'feature',
      options,
      appTree
    );
    const files = tree.files;
    expect(
      files.includes(`${projectPath}/src/app/foo.actions.ts`)
    ).toBeTruthy();
    expect(
      files.includes(`${projectPath}/src/app/foo.actions.spec.ts`)
    ).toBeFalsy();
    expect(
      files.includes(`${projectPath}/src/app/foo.reducer.ts`)
    ).toBeTruthy();
    expect(
      files.includes(`${projectPath}/src/app/foo.reducer.spec.ts`)
    ).toBeTruthy();
    expect(
      files.includes(`${projectPath}/src/app/foo.effects.ts`)
    ).toBeTruthy();
    expect(
      files.includes(`${projectPath}/src/app/foo.effects.spec.ts`)
    ).toBeTruthy();
    expect(
      files.includes(`${projectPath}/src/app/foo.selectors.ts`)
    ).toBeTruthy();
    expect(
      files.includes(`${projectPath}/src/app/foo.selectors.spec.ts`)
    ).toBeTruthy();
    expect(files.includes(`${projectPath}/src/app/foo.model.ts`)).toBeFalsy();
  });

  it('should not create test files when skipTests is true', async () => {
    const options = { ...defaultOptions, skipTests: true };

    const tree = await schematicRunner.runSchematic(
      'feature',
      options,
      appTree
    );
    const files = tree.files;
    expect(
      files.includes(`${projectPath}/src/app/foo.actions.ts`)
    ).toBeTruthy();
    expect(
      files.includes(`${projectPath}/src/app/foo.actions.spec.ts`)
    ).toBeFalsy();
    expect(
      files.includes(`${projectPath}/src/app/foo.reducer.ts`)
    ).toBeTruthy();
    expect(
      files.includes(`${projectPath}/src/app/foo.reducer.spec.ts`)
    ).toBeFalsy();
    expect(
      files.includes(`${projectPath}/src/app/foo.effects.ts`)
    ).toBeTruthy();
    expect(
      files.includes(`${projectPath}/src/app/foo.effects.spec.ts`)
    ).toBeFalsy();
    expect(
      files.includes(`${projectPath}/src/app/foo.selectors.ts`)
    ).toBeTruthy();
    expect(
      files.includes(`${projectPath}/src/app/foo.selectors.spec.ts`)
    ).toBeFalsy();
  });

  it('should create all files of a feature to specified project if provided', async () => {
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
      'feature',
      options,
      appTree
    );
    const files = tree.files;
    expect(
      files.includes(`${specifiedProjectPath}/src/lib/foo.actions.ts`)
    ).toBeTruthy();
    expect(
      files.includes(`${specifiedProjectPath}/src/lib/foo.actions.spec.ts`)
    ).toBeFalsy();
    expect(
      files.includes(`${specifiedProjectPath}/src/lib/foo.reducer.ts`)
    ).toBeTruthy();
    expect(
      files.includes(`${specifiedProjectPath}/src/lib/foo.reducer.spec.ts`)
    ).toBeTruthy();
    expect(
      files.includes(`${specifiedProjectPath}/src/lib/foo.effects.ts`)
    ).toBeTruthy();
    expect(
      files.includes(`${specifiedProjectPath}/src/lib/foo.effects.spec.ts`)
    ).toBeTruthy();
    expect(
      files.includes(`${specifiedProjectPath}/src/lib/foo.selectors.ts`)
    ).toBeTruthy();
    expect(
      files.includes(`${specifiedProjectPath}/src/lib/foo.selectors.spec.ts`)
    ).toBeTruthy();
  });

  it('should create all files of a feature within grouped folders if group is set', async () => {
    const options = { ...defaultOptions, group: true };

    const tree = await schematicRunner.runSchematic(
      'feature',
      options,
      appTree
    );
    const files = tree.files;
    expect(
      files.includes(`${projectPath}/src/app/actions/foo.actions.ts`)
    ).toBeTruthy();
    expect(
      files.includes(`${projectPath}/src/app/reducers/foo.reducer.ts`)
    ).toBeTruthy();
    expect(
      files.includes(`${projectPath}/src/app/reducers/foo.reducer.spec.ts`)
    ).toBeTruthy();
    expect(
      files.includes(`${projectPath}/src/app/effects/foo.effects.ts`)
    ).toBeTruthy();
    expect(
      files.includes(`${projectPath}/src/app/effects/foo.effects.spec.ts`)
    ).toBeTruthy();
    expect(
      files.includes(`${projectPath}/src/app/selectors/foo.selectors.ts`)
    ).toBeTruthy();
    expect(
      files.includes(`${projectPath}/src/app/selectors/foo.selectors.spec.ts`)
    ).toBeTruthy();
  });

  it('should respect the path provided for the feature name', async () => {
    const options = {
      ...defaultOptions,
      name: 'foo/Foo',
      group: true,
      module: '../app',
    };

    const tree = await schematicRunner.runSchematic(
      'feature',
      options,
      appTree
    );
    const moduleFileContent = tree.readContent(
      `${projectPath}/src/app/app-module.ts`
    );

    expect(moduleFileContent).toMatchSnapshot();
  });

  it('should have all api effect if api flag enabled', async () => {
    const options = {
      ...defaultOptions,
      api: true,
    };

    const tree = await schematicRunner.runSchematic(
      'feature',
      options,
      appTree
    );
    const fileContent = tree.readContent(
      `${projectPath}/src/app/foo.effects.ts`
    );

    expect(fileContent).toMatchSnapshot();
  });

  it('should have all api actions in reducer if api flag enabled', async () => {
    const options = {
      ...defaultOptions,
      api: true,
    };

    const tree = await schematicRunner.runSchematic(
      'feature',
      options,
      appTree
    );
    const fileContent = tree.readContent(
      `${projectPath}/src/app/foo.reducer.ts`
    );

    expect(fileContent).toMatchSnapshot();
  });

  it('should have all api effect with prefix if api flag enabled', async () => {
    const options = {
      ...defaultOptions,
      api: true,
      prefix: 'custom',
    };

    const tree = await schematicRunner.runSchematic(
      'feature',
      options,
      appTree
    );
    const fileContent = tree.readContent(
      `${projectPath}/src/app/foo.effects.ts`
    );

    expect(fileContent).toMatchSnapshot();
  });

  it('should have all api actions with prefix in reducer if api flag enabled', async () => {
    const options = {
      ...defaultOptions,
      api: true,
      prefix: 'custom',
    };

    const tree = await schematicRunner.runSchematic(
      'feature',
      options,
      appTree
    );
    const fileContent = tree.readContent(
      `${projectPath}/src/app/foo.reducer.ts`
    );

    expect(fileContent).toMatchSnapshot();
  });

  it('should create all files of a feature with an entity', async () => {
    const options = { ...defaultOptions, entity: true };

    const tree = await schematicRunner.runSchematic(
      'feature',
      options,
      appTree
    );
    const paths = [
      `${projectPath}/src/app/foo.actions.ts`,
      `${projectPath}/src/app/foo.reducer.ts`,
      `${projectPath}/src/app/foo.reducer.spec.ts`,
      `${projectPath}/src/app/foo.effects.ts`,
      `${projectPath}/src/app/foo.effects.spec.ts`,
      `${projectPath}/src/app/foo.model.ts`,
    ];

    paths.forEach((path) => {
      expect(tree.files.includes(path)).toBeTruthy();
      expect(tree.readContent(path)).toMatchSnapshot();
    });
  });

  describe('with an entity', () => {
    // The entity actions have fixed names and no success or failure
    // actions; the effect may only use actions that exist.
    const effects = async (options: Partial<FeatureOptions>) => {
      const tree = await schematicRunner.runSchematic(
        'feature',
        { ...defaultOptions, entity: true, ...options },
        appTree
      );

      return {
        actions: tree.readContent(`${projectPath}/src/app/foo.actions.ts`),
        effects: tree.readContent(`${projectPath}/src/app/foo.effects.ts`),
      };
    };

    it('should not use api actions the entity actions do not have', async () => {
      const { actions, effects: content } = await effects({ api: true });

      expect(actions).not.toContain('Success');
      expect(content).not.toContain('loadFoosSuccess');
      expect(content).not.toContain('loadFoosFailure');
      expect(content).toContain('ofType(FooActions.loadFoos)');
    });

    it('should not use a prefix the entity actions do not have', async () => {
      const { actions, effects: content } = await effects({
        prefix: 'custom',
      });

      expect(actions).toContain("'Load Foos'");
      expect(content).not.toContain('customFoos');
      expect(content).toContain('ofType(FooActions.loadFoos)');
    });
  });

  it('should fail with a validation error if the name is missing', async () => {
    await expect(
      schematicRunner.runSchematic('feature', { project: 'bar' }, appTree)
    ).rejects.toThrow("must have required property 'name'");
  });
});
