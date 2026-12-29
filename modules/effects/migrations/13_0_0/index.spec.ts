import { tags } from '@angular-devkit/core';
import {
  UnitTestTree,
} from '@angular-devkit/schematics/testing';
import {
  createWorkspace,
} from '@ngrx/schematics-core/testing';
import * as path from 'path';
import { createSourceSchematicTestRunner } from '@ngrx/schematics-core/testing/schematic-test-runner';
import type { SourceSchematicTestRunner } from '@ngrx/schematics-core/testing/schematic-test-runner';

describe('Effects Migration 13_0_0', () => {
  describe('@Effect to createEffect', () => {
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

    it('migrates to createEffect for dispatching effects', async () => {
      const input = tags.stripIndent`
      @Injectable()
      export class SomeEffectsClass {
        constructor(private actions$: Actions) {}
        @Effect()
        foo$ = this.actions$.pipe(
          ofType<LoginAction>(AuthActions.login),
          tap(action => console.log(action))
        );
      }
    `;

      const output = tags.stripIndent`
      @Injectable()
      export class SomeEffectsClass {
        constructor(private actions$: Actions) {}

        foo$ = createEffect(() => this.actions$.pipe(
          ofType<LoginAction>(AuthActions.login),
          tap(action => console.log(action))
        ));
      }
    `;

      await runTest(input, output);
    });

    it('migrates to createEffect for non-dispatching effects', async () => {
      const input = tags.stripIndent`
      @Injectable()
      export class SomeEffectsClass {
        constructor(private actions$: Actions) {}
        @Effect({ dispatch: false })
        bar$ = this.actions$.pipe(
          ofType(AuthActions.login, AuthActions.logout),
          tap(action => console.log(action))
        );
      }
    `;

      const output = tags.stripIndent`
      @Injectable()
      export class SomeEffectsClass {
        constructor(private actions$: Actions) {}

        bar$ = createEffect(() => this.actions$.pipe(
          ofType(AuthActions.login, AuthActions.logout),
          tap(action => console.log(action))
        ), { dispatch: false });
      }
    `;

      await runTest(input, output);
    });

    it('migrates to createEffect for effects as functions', async () => {
      const input = tags.stripIndent`
      @Injectable()
      export class SomeEffectsClass {
        constructor(private actions$: Actions) {}
        @Effect()
        baz$ = ({ debounce = 300, scheduler = asyncScheduler } = {}) => this.actions$.pipe(
          ofType(login),
          tap(action => console.log(action))
        );
      }
    `;

      const output = tags.stripIndent`
      @Injectable()
      export class SomeEffectsClass {
        constructor(private actions$: Actions) {}

        baz$ = createEffect(() => ({ debounce = 300, scheduler = asyncScheduler } = {}) => this.actions$.pipe(
          ofType(login),
          tap(action => console.log(action))
        ));
      }
    `;

      await runTest(input, output);
    });

    it('keeps other decorators', async () => {
      const input = tags.stripIndent`
      @Injectable()
      export class SomeEffectsClass {
        constructor(private actions$: Actions) {}
        @Effect()
        @Log()
        login$ = this.actions$.pipe(
          ofType('LOGIN'),
          map(() => ({ type: 'LOGGED_IN' }))
        );
        @Log()
        @Effect()
        logout$ = this.actions$.pipe(
          ofType('LOGOUT'),
          map(() => ({ type: 'LOGGED_OUT' }))
        );
      }
    `;

      const output = tags.stripIndent`
      @Injectable()
      export class SomeEffectsClass {
        constructor(private actions$: Actions) {}

        @Log()
        login$ = createEffect(() => this.actions$.pipe(
          ofType('LOGIN'),
          map(() => ({ type: 'LOGGED_IN' }))
        ));

        @Log()
        logout$ = createEffect(() => this.actions$.pipe(
          ofType('LOGOUT'),
          map(() => ({ type: 'LOGGED_OUT' }))
        ));
      }
    `;

      await runTest(input, output);
    });

    it('imports createEffect from effects', async () => {
      const input = tags.stripIndent`
      import { Actions, ofType, Effect } from '@ngrx/effects';
      @Injectable()
      export class SomeEffectsClass {
        constructor(private actions$: Actions) {}
      }
    `;

      const output = tags.stripIndent`
      import { Actions, ofType, createEffect } from '@ngrx/effects';
      @Injectable()
      export class SomeEffectsClass {
        constructor(private actions$: Actions) {}
      }
    `;

      await runTest(input, output);
    });

    it('does not import createEffect if already imported', async () => {
      const input = tags.stripIndent`
      import { Actions, Effect, createEffect, ofType } from '@ngrx/effects';
      @Injectable()
      export class SomeEffectsClass {
        @Effect()
        logout$ = this.actions$.pipe(
          ofType('LOGOUT'),
          map(() => ({ type: 'LOGGED_OUT' }))
        );
        constructor(private actions$: Actions) {}
      }
    `;

      const output = tags.stripIndent`
      import { Actions, createEffect, ofType } from '@ngrx/effects';
      @Injectable()
      export class SomeEffectsClass {

        logout$ = createEffect(() => this.actions$.pipe(
          ofType('LOGOUT'),
          map(() => ({ type: 'LOGGED_OUT' }))
        ));
        constructor(private actions$: Actions) {}
      }
    `;

      await runTest(input, output);
    });

    it('does not migrate if the createEffect syntax is already used', async () => {
      const input = tags.stripIndent`
      import { Actions, createEffect, ofType } from '@ngrx/effects';
      @Injectable()
      export class SomeEffectsClass {
        logout$ = createEffect(() => this.actions$.pipe(
          ofType('LOGOUT'),
          map(() => ({ type: 'LOGGED_OUT' }))
        ));
        constructor(private actions$: Actions) {}
      }
    `;

      await runTest(input, input);
    });

    it('removes the @Effect decorator', async () => {
      const input = tags.stripIndent`
        import { Actions, createEffect, ofType } from '@ngrx/effects';
        @Injectable()
        export class SomeEffectsClass {
          @Effect()
          logout$ = createEffect(() => this.actions$.pipe(
            ofType('LOGOUT'),
            map(() => ({ type: 'LOGGED_OUT' }))
          ));
          constructor(private actions$: Actions) {}
        }
      `;
      const output = tags.stripIndent`
        import { Actions, createEffect, ofType } from '@ngrx/effects';
        @Injectable()
        export class SomeEffectsClass {
          logout$ = createEffect(() => this.actions$.pipe(
            ofType('LOGOUT'),
            map(() => ({ type: 'LOGGED_OUT' }))
          ));
          constructor(private actions$: Actions) {}
        }
      `;
      await runTest(input, output);
    });

    describe('imports and effects that cannot be wrapped', () => {
      const imp = `import { Effect } from '@ngrx/effects';\n`;

      it('migrates an aliased Effect import', async () => {
        await runTest(
          `import { Effect as Fx } from '@ngrx/effects';\nclass E {\n  @Fx() a$ = this.actions$.pipe();\n}\n`,
          `import { createEffect as Fx } from '@ngrx/effects';\nclass E {\n   a$ = Fx(() => this.actions$.pipe());\n}\n`
        );
      });

      it('migrates an effect through a namespace import', async () => {
        await runTest(
          `import * as fx from '@ngrx/effects';\nclass E {\n  @fx.Effect() a$ = this.actions$.pipe();\n}\n`,
          `import * as fx from '@ngrx/effects';\nclass E {\n   a$ = fx.createEffect(() => this.actions$.pipe());\n}\n`
        );
      });

      it('wraps an initializer that only mentions createEffect', async () => {
        await runTest(
          imp +
            `class E {\n  @Effect() a$ = this.actions$.pipe(map(() => createEffectFailed()));\n}\n`,
          `import { createEffect } from '@ngrx/effects';\nclass E {\n   a$ = createEffect(() => this.actions$.pipe(map(() => createEffectFailed())));\n}\n`
        );
      });

      it('keeps @Effect on an effect without an initializer, and warns', async () => {
        const logs: string[] = [];
        schematicRunner.logger.subscribe((entry) => logs.push(entry.message));

        await runTest(
          imp +
            `class E {\n  @Effect() a$ = this.actions$.pipe();\n  @Effect() b$: Observable<Action>;\n}\n`,
          `import { Effect, createEffect } from '@ngrx/effects';\nclass E {\n   a$ = createEffect(() => this.actions$.pipe());\n  @Effect() b$: Observable<Action>;\n}\n`
        );
        expect(logs).toContainEqual(
          expect.stringContaining("'b$' has no initializer")
        );
      });
    });

    async function runTest(input: string, expected: string) {
      const effectPath = '/some.effects.ts';
      appTree.create(effectPath, input);

      const tree = await schematicRunner.runSchematic(
        `ngrx-effects-migration-03`,
        {},
        appTree
      );

      const actual = tree.readContent(effectPath);

      const removeEmptyLines = (value: string) =>
        value.replace(/^\s*$(?:\r\n?|\n)/gm, '');

      expect(removeEmptyLines(actual)).toBe(removeEmptyLines(expected));
    }
  });
});
