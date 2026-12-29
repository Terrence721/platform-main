import { UnitTestTree } from '@angular-devkit/schematics/testing';
import * as path from 'path';
import { Schema as StoreDevtoolsOptions } from '../schematics/ng-add/store-devtools/schema';
import {
  createWorkspace,
  createSourceSchematicTestRunner,
  type SourceSchematicTestRunner,
} from '@ngrx/schematics-core/testing';

// Proves the real `ng add @ngrx/store-devtools` resolution path works - see
// modules/store/collection.spec.ts for the full rationale, identical here.
describe('Store-Devtools package collection.json (real `ng add @ngrx/store-devtools` path)', () => {
  let schematicRunner: SourceSchematicTestRunner;
  const defaultOptions: StoreDevtoolsOptions = {
    skipPackageJson: false,
    project: 'bar',
    module: 'app-module',
  };

  let baseTree: UnitTestTree;
  let appTree: UnitTestTree;

  beforeAll(async () => {
    schematicRunner = await createSourceSchematicTestRunner(
      '@ngrx/store-devtools',
      path.join(process.cwd(), 'modules/store-devtools/collection.json')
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

    expect(packageJson.dependencies['@ngrx/store-devtools']).toBeDefined();
  });
});
