import { UnitTestTree } from '@angular-devkit/schematics/testing';
import * as path from 'path';
import {
  getTestProjectPath,
  createWorkspace,
  createSourceSchematicTestRunner,
  type SourceSchematicTestRunner,
} from '@ngrx/schematics-core/testing';

describe('CLI Schematic', () => {
  const defaultOptions = {
    name: 'foo',
    project: 'bar',
  };

  const projectPath = getTestProjectPath();

  let schematicRunner: SourceSchematicTestRunner;
  let appTree: UnitTestTree;

  beforeEach(async () => {
    schematicRunner = await createSourceSchematicTestRunner(
      '@ngrx/schematics',
      path.join(process.cwd(), 'modules/schematics/collection.json')
    );
    appTree = await createWorkspace(schematicRunner, appTree);
  });

  it('should create a class by the angular/cli', async () => {
    const options = { ...defaultOptions };
    const tree = await schematicRunner.runSchematic('class', options, appTree);
    const content = tree.readContent(`${projectPath}/src/app/foo.ts`);

    expect(content).toMatch(/export class Foo/);
  });
});
