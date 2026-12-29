import { UnitTestTree } from '@angular-devkit/schematics/testing';
import * as path from 'path';
import {
  createSourceSchematicTestRunner,
  type SourceSchematicTestRunner,
  createWorkspace,
} from '@ngrx/schematics-core/testing';

describe('ng-add Schematic', () => {
  let schematicRunner: SourceSchematicTestRunner;
  let baseTree: UnitTestTree;

  const defaultWorkspace = {
    version: 1,
    projects: {},
  };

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

  it('should add @ngrx/schematics into schematicCollections ', async () => {
    appTree.overwrite(
      '/angular.json',
      JSON.stringify(
        {
          ...defaultWorkspace,
          cli: { schematicCollections: ['existingCollection'] },
        },
        undefined,
        2
      )
    );

    const tree = await schematicRunner.runSchematic('ng-add', {}, appTree);
    const workspace = JSON.parse(tree.readContent('/angular.json'));
    expect(workspace.cli.schematicCollections).toEqual([
      'existingCollection',
      '@ngrx/schematics',
    ]);
  });

  it('should create schematicCollections is not defined', async () => {
    appTree.overwrite(
      '/angular.json',
      JSON.stringify(defaultWorkspace, undefined, 2)
    );

    const tree = await schematicRunner.runSchematic('ng-add', {}, appTree);
    const workspace = JSON.parse(tree.readContent('/angular.json'));
    expect(workspace.cli.schematicCollections).toEqual(['@ngrx/schematics']);
  });

  it('should create schematicCollections is not defined using the original defaultCollection ', async () => {
    appTree.overwrite(
      '/angular.json',
      JSON.stringify(
        {
          ...defaultWorkspace,
          cli: { defaultCollection: 'existingCollection' },
        },
        undefined,
        2
      )
    );

    const tree = await schematicRunner.runSchematic('ng-add', {}, appTree);
    const workspace = JSON.parse(tree.readContent('/angular.json'));
    expect(workspace.cli.schematicCollections).toEqual([
      'existingCollection',
      '@ngrx/schematics',
    ]);
  });

  it('should not add @ngrx/schematics again when ng-add runs twice', async () => {
    appTree.overwrite(
      '/angular.json',
      JSON.stringify(defaultWorkspace, undefined, 2)
    );

    const once = await schematicRunner.runSchematic('ng-add', {}, appTree);
    const twice = await schematicRunner.runSchematic('ng-add', {}, once);
    const workspace = JSON.parse(twice.readContent('/angular.json'));
    expect(workspace.cli.schematicCollections).toEqual(['@ngrx/schematics']);
  });

  it('should not list @ngrx/schematics twice when it was the defaultCollection', async () => {
    appTree.overwrite(
      '/angular.json',
      JSON.stringify(
        {
          ...defaultWorkspace,
          cli: { defaultCollection: '@ngrx/schematics' },
        },
        undefined,
        2
      )
    );

    const tree = await schematicRunner.runSchematic('ng-add', {}, appTree);
    const workspace = JSON.parse(tree.readContent('/angular.json'));
    expect(workspace.cli.schematicCollections).toEqual(['@ngrx/schematics']);
    expect(workspace.cli.defaultCollection).toBeUndefined();
  });
});
