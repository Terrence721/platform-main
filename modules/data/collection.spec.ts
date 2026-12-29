import { UnitTestTree } from '@angular-devkit/schematics/testing';
import * as path from 'path';
import { Schema as DataEntityOptions } from '../schematics/ng-add/data/schema';
import {
  createWorkspace,
  createSourceSchematicTestRunner,
  type SourceSchematicTestRunner,
} from '@ngrx/schematics-core/testing';

// Proves the real `ng add @ngrx/data` resolution path works - see
// modules/store/collection.spec.ts for the full rationale, identical here.
describe('Data package collection.json (real `ng add @ngrx/data` path)', () => {
  let schematicRunner: SourceSchematicTestRunner;
  const defaultOptions: DataEntityOptions = {
    skipPackageJson: false,
    project: 'bar',
    module: 'app-module',
  };

  let baseTree: UnitTestTree;
  let appTree: UnitTestTree;

  beforeAll(async () => {
    schematicRunner = await createSourceSchematicTestRunner(
      '@ngrx/data',
      path.join(process.cwd(), 'modules/data/collection.json')
    );
    baseTree = await createWorkspace(schematicRunner, appTree);
  });

  beforeEach(() => {
    appTree = new UnitTestTree(baseTree.branch());
  });

  it('resolves the literal "ng-add" schematic name and updates package.json', async () => {
    const options = { ...defaultOptions };

    const tree = await schematicRunner.runSchematic('ng-add', options, appTree);
    const packageJson = JSON.parse(tree.readContent('/package.json'));

    expect(packageJson.dependencies['@ngrx/data']).toBeDefined();
  });
});
