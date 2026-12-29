import { UnitTestTree } from '@angular-devkit/schematics/testing';
import * as path from 'path';
import { Schema as SchemaOptions } from '../schematics/ng-add/component/schema';
import {
  createWorkspace,
  createSourceSchematicTestRunner,
  type SourceSchematicTestRunner,
} from '@ngrx/schematics-core/testing';

// Proves the real `ng add @ngrx/component` resolution path works - see
// modules/store/collection.spec.ts for the full rationale, identical here.
describe('Component package collection.json (real `ng add @ngrx/component` path)', () => {
  let schematicRunner: SourceSchematicTestRunner;
  const defaultOptions: SchemaOptions = {
    skipPackageJson: false,
  };

  let baseTree: UnitTestTree;
  let appTree: UnitTestTree;

  beforeAll(async () => {
    schematicRunner = await createSourceSchematicTestRunner(
      '@ngrx/component',
      path.join(process.cwd(), 'modules/component/collection.json')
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

    expect(packageJson.dependencies['@ngrx/component']).toBeDefined();
  });
});
