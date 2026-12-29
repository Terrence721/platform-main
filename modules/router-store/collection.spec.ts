import { UnitTestTree } from '@angular-devkit/schematics/testing';
import * as path from 'path';
import { Schema as RouterStoreOptions } from '../schematics/ng-add/router-store/schema';
import {
  createWorkspace,
  createSourceSchematicTestRunner,
  type SourceSchematicTestRunner,
} from '@ngrx/schematics-core/testing';

// Proves the real `ng add @ngrx/router-store` resolution path works - see
// modules/store/collection.spec.ts for the full rationale, identical here.
describe('Router Store package collection.json (real `ng add @ngrx/router-store` path)', () => {
  let schematicRunner: SourceSchematicTestRunner;
  const defaultOptions: RouterStoreOptions = {
    skipPackageJson: false,
    module: 'app-module',
  };

  let baseTree: UnitTestTree;
  let appTree: UnitTestTree;

  beforeAll(async () => {
    schematicRunner = await createSourceSchematicTestRunner(
      '@ngrx/router-store',
      path.join(process.cwd(), 'modules/router-store/collection.json')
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

    expect(packageJson.dependencies['@ngrx/router-store']).toBeDefined();
  });
});
