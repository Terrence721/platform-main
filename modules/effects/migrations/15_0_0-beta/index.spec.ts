import { tags } from '@angular-devkit/core';
import {
  UnitTestTree,
} from '@angular-devkit/schematics/testing';
import * as path from 'path';
import { createWorkspace } from '@ngrx/schematics-core/testing';
import { createSourceSchematicTestRunner } from '@ngrx/schematics-core/testing/schematic-test-runner';
import type { SourceSchematicTestRunner } from '@ngrx/schematics-core/testing/schematic-test-runner';

describe('Effects Migration 15_0_0-beta', () => {
  const collectionPath = path.join(
    process.cwd(),
    'modules/effects/migrations/migration.json'
  );
  let schematicRunner: SourceSchematicTestRunner;

  let baseTree: UnitTestTree;
  let appTree: UnitTestTree;

  beforeAll(async () => {
    schematicRunner = await createSourceSchematicTestRunner(
      'schematics',
      collectionPath
    );
    baseTree = await createWorkspace(schematicRunner, appTree);
  });

  beforeEach(() => {
    appTree = new UnitTestTree(baseTree.branch());
  });

  it('replace array in provideEffects', async () => {
    const input = tags.stripIndent`
        import { enableProdMode, isDevMode } from '@angular/core';
        import { bootstrapApplication } from '@angular/platform-browser';
        import {
          provideRouter,
          withEnabledBlockingInitialNavigation,
        } from '@angular/router';
        import { provideStore } from '@ngrx/store';
        import { provideEffects } from '@ngrx/effects';
        import { provideRouterStore, routerReducer } from '@ngrx/router-store';
        import { provideStoreDevtools } from '@ngrx/store-devtools';

        import { AppComponent } from './app/app.component';

        import { environment } from './environments/environment';
        import { AppEffects } from './app/app.effects';

        if (environment.production) {
          enableProdMode();
        }

        bootstrapApplication(AppComponent, {
          providers: [
            provideStore({ router: routerReducer }),
            provideRouter(
              [
                {
                  path: 'feature',
                  loadChildren: () =>
                    import('./app/lazy/feature.routes').then((m) => m.routes),
                  providers: [
                    provideEffects([]),
                    provideEffects([AppEffects]),
                    provideEffects([AppEffects1, AppEffect2]),
                  ]
                },
              ],
              withEnabledBlockingInitialNavigation()
            ),
            provideStoreDevtools({
              maxAge: 25,
              logOnly: !isDevMode(),
              name: 'NgRx Standalone App',
            }),
            provideRouterStore(),
            provideEffects([]),
            provideEffects([AppEffects]),
            provideEffects([AppEffects1,AppEffect2]),
          ],
        });
      `;

    const expected = tags.stripIndent`
        import { enableProdMode, isDevMode } from '@angular/core';
        import { bootstrapApplication } from '@angular/platform-browser';
        import {
          provideRouter,
          withEnabledBlockingInitialNavigation,
        } from '@angular/router';
        import { provideStore } from '@ngrx/store';
        import { provideEffects } from '@ngrx/effects';
        import { provideRouterStore, routerReducer } from '@ngrx/router-store';
        import { provideStoreDevtools } from '@ngrx/store-devtools';

        import { AppComponent } from './app/app.component';

        import { environment } from './environments/environment';
        import { AppEffects } from './app/app.effects';

        if (environment.production) {
          enableProdMode();
        }

        bootstrapApplication(AppComponent, {
          providers: [
            provideStore({ router: routerReducer }),
            provideRouter(
              [
                {
                  path: 'feature',
                  loadChildren: () =>
                    import('./app/lazy/feature.routes').then((m) => m.routes),
                  providers: [
                    provideEffects(),
                    provideEffects(AppEffects),
                    provideEffects(AppEffects1, AppEffect2),
                  ]
                },
              ],
              withEnabledBlockingInitialNavigation()
            ),
            provideStoreDevtools({
              maxAge: 25,
              logOnly: !isDevMode(),
              name: 'NgRx Standalone App',
            }),
            provideRouterStore(),
            provideEffects(),
            provideEffects(AppEffects),
            provideEffects(AppEffects1,AppEffect2),
          ],
        });
      `;

    appTree.create('main.ts', input);

    const tree = await schematicRunner.runSchematic(
      `ngrx-effects-migration-15-beta`,
      {},
      appTree
    );

    const actual = tree.readContent('main.ts');

    expect(actual).toBe(expected);
  });

  describe('more call forms', () => {
    const imp = `import { provideEffects } from '@ngrx/effects';\n`;

    const verify = async (input: string, output: string) => {
      appTree.create('main.ts', input);
      const tree = await schematicRunner.runSchematic(
        `ngrx-effects-migration-15-beta`,
        {},
        appTree
      );
      expect(tree.readContent('main.ts')).toBe(output);
    };

    it('keeps comments and line breaks between the effects', async () => {
      await verify(
        imp +
          `const p = provideEffects([\n  A, // users\n  // orders\n  B,\n]);\n`,
        imp +
          `const p = provideEffects(\n  A, // users\n  // orders\n  B,\n);\n`
      );
    });

    it('migrates aliased and namespace imports', async () => {
      await verify(
        `import { provideEffects as pe } from '@ngrx/effects';\nimport * as fx from '@ngrx/effects';\nconst a = pe([A, B]);\nconst b = fx.provideEffects([C]);\n`,
        `import { provideEffects as pe } from '@ngrx/effects';\nimport * as fx from '@ngrx/effects';\nconst a = pe(A, B);\nconst b = fx.provideEffects(C);\n`
      );
    });

    it('spreads an array held in a variable', async () => {
      await verify(
        imp + `const EFFECTS = [A, B];\nconst p = provideEffects(EFFECTS);\n`,
        imp + `const EFFECTS = [A, B];\nconst p = provideEffects(...EFFECTS);\n`
      );
    });
  });
});
