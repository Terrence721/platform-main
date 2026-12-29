import { UnitTestTree } from '@angular-devkit/schematics/testing';
import * as path from 'path';
import { Schema as SchemaOptions } from './schema';
import {
  createSourceSchematicTestRunner,
  createWorkspace,
  type SourceSchematicTestRunner,
} from '@ngrx/schematics-core/testing';

describe('Component ng-add Schematic', () => {
  let schematicRunner: SourceSchematicTestRunner;
  const defaultOptions: SchemaOptions = {
    skipPackageJson: false,
  };

  let appTree: UnitTestTree;

  beforeAll(async () => {
    schematicRunner = await createSourceSchematicTestRunner(
      '@ngrx/component',
      path.join(process.cwd(), 'modules/schematics/collection.json')
    );
  });

  beforeEach(async () => {
    appTree = await createWorkspace(schematicRunner, appTree);
  });

  it('should update package.json', async () => {
    const options = { ...defaultOptions };

    const tree = await schematicRunner.runSchematic(
      'component-ng-add',
      options,
      appTree
    );
    const packageJson = JSON.parse(tree.readContent('/package.json'));

    expect(packageJson.dependencies['@ngrx/component']).toBeDefined();
  });

  it('should skip package.json update', async () => {
    const options = { ...defaultOptions, skipPackageJson: true };

    const tree = await schematicRunner.runSchematic(
      'component-ng-add',
      options,
      appTree
    );
    const packageJson = JSON.parse(tree.readContent('/package.json'));

    expect(packageJson.dependencies['@ngrx/component']).toBeUndefined();
  });
});
