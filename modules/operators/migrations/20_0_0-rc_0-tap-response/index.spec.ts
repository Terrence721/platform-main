import * as path from 'path';
import { UnitTestTree } from '@angular-devkit/schematics/testing';
import {
  createWorkspace,
  createSourceSchematicTestRunner,
  type SourceSchematicTestRunner,
} from '@ngrx/schematics-core/testing';

describe('migrate tapResponse', () => {
  const collectionPath = path.join(
    process.cwd(),
    'modules/operators/migrations/migration.json'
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

  const verifySchematic = async (input: string, output: string) => {
    appTree.create('main.ts', input);

    const tree = await schematicRunner.runSchematic(
      '20.0.0-rc_0-tap-response',
      {},
      appTree
    );

    const actual = tree.readContent('main.ts');

    const normalize = (s: string) => s.replace(/\s+/g, '').replace(/;/g, '');
    expect(normalize(actual)).toBe(normalize(output));
  };

  it('migrates basic tapResponse signature', async () => {
    const input = `import { tapResponse } from '@ngrx/operators';
tapResponse(() => {}, () => {});
`;

    const output = `import { tapResponse } from '@ngrx/operators';
tapResponse({
    next: () => { },
    error: () => { }
});
`;

    await verifySchematic(input, output);
  });

  it('migrates tapResponse with complete callback', async () => {
    const input = `
    import { tapResponse } from '@ngrx/operators';
    tapResponse(
      () => next,
      () => error,
      () => complete
    );
  `;

    const output = `
    import { tapResponse } from '@ngrx/operators';
    tapResponse({
      next: () => next,
      error: () => error,
      complete: () => complete
    });
  `;

    await verifySchematic(input, output);
  });

  it('migrates aliased tapResponse calls', async () => {
    const input = `
    import { tapResponse } from '@ngrx/operators';
    const myTapResponse = tapResponse;
    myTapResponse(
      () => next,
      () => error
    );
  `;

    const output = `
    import { tapResponse } from '@ngrx/operators';
    const myTapResponse = tapResponse;
    myTapResponse({
      next: () => next,
      error: () => error
    });
  `;

    await verifySchematic(input, output);
  });

  it('migrates namespaced tapResponse calls', async () => {
    const input = `import * as operators from '@ngrx/operators';
operators.tapResponse(() => next, () => error, () => complete);
`;

    const output = `import * as operators from '@ngrx/operators';
operators.tapResponse({
    next: () => next,
    error: () => error,
    complete: () => complete
});
`;

    await verifySchematic(input, output);
  });

  it('skips tapResponse if not imported from @ngrx/operators', async () => {
    const input = `import { tapResponse } from '@ngrx/component';
tapResponse(() => {}, () => {});
`;

    await verifySchematic(input, input);
  });

  it('skips correct tapResponse signature', async () => {
    const input = `import { tapResponse } from '@ngrx/operators';
tapResponse({
    next: () => { },
    error: () => { }
});
`;

    await verifySchematic(input, input);
  });

  it('migrates tapResponse inside a full component-like body', async () => {
    const input = `import { tapResponse } from '@ngrx/operators';
function handle() {
  return tapResponse(() => next(), () => error(), () => complete());
}
`;

    const output = `import { tapResponse } from '@ngrx/operators';
function handle() {
  return tapResponse({
    next: () => next(),
    error: () => error(),
    complete: () => complete()
  });
}
`;

    await verifySchematic(input, output);
  });

  it('migrates tapResponse(onNext, onError) to object form', async () => {
    const input = `
    import { tapResponse } from '@ngrx/operators';
    const obs = tapResponse(
      (value) => console.log(value),
      (error) => console.error(error)
    );
  `;

    const output = `
    import { tapResponse } from '@ngrx/operators';
    const obs = tapResponse({
      next: (value) => console.log(value),
      error: (error) => console.error(error)
    });
  `;
    await verifySchematic(input, output);
  });

  it('skips migrating tapResponse imported from another module', async () => {
    const input = `
    import { tapResponse } from 'some-other-lib';
    const obs = tapResponse(
      (value) => console.log(value),
      (error) => console.error(error)
    );
  `;

    await verifySchematic(input, input);
  });

  describe('exact output', () => {
    const imp = `import { tapResponse } from '@ngrx/operators';\n`;

    // Compares the whole file, whitespace included.
    const verifyExact = async (input: string, output: string) => {
      appTree.create('main.ts', input);
      const tree = await schematicRunner.runSchematic(
        '20.0.0-rc_0-tap-response',
        {},
        appTree
      );
      expect(tree.readContent('main.ts')).toBe(output);
    };

    it('keeps the callbacks formatting and comments', async () => {
      await verifyExact(
        imp +
          `const x = tapResponse(\n  (users) => {\n    // keep me\n    this.users.set(users);\n  },\n  (e: HttpErrorResponse) => this.log(e.message)\n);\n`,
        imp +
          `const x = tapResponse({\n  next: (users) => {\n    // keep me\n    this.users.set(users);\n  },\n  error: (e: HttpErrorResponse) => this.log(e.message)\n});\n`
      );
    });

    it('keeps comments between the arguments and a trailing comma', async () => {
      await verifyExact(
        imp +
          `const x = tapResponse(\n  // on next\n  () => a(),\n  // on error\n  () => b(),\n);\n`,
        imp +
          `const x = tapResponse({\n  // on next\n  next: () => a(),\n  // on error\n  error: () => b(),\n});\n`
      );
    });

    it('keeps Windows line endings', async () => {
      await verifyExact(
        `import { tapResponse } from '@ngrx/operators';\r\nconst x = tapResponse(\r\n  () => a(),\r\n  () => b()\r\n);\r\n`,
        `import { tapResponse } from '@ngrx/operators';\r\nconst x = tapResponse({\r\n  next: () => a(),\r\n  error: () => b()\r\n});\r\n`
      );
    });

    it('migrates a tapResponse nested in a callback', async () => {
      await verifyExact(
        imp +
          `const x = tapResponse(\n  () => inner$.pipe(tapResponse(() => a(), () => b())),\n  () => c()\n);\n`,
        imp +
          `const x = tapResponse({\n  next: () => inner$.pipe(tapResponse({ next: () => a(), error: () => b() })),\n  error: () => c()\n});\n`
      );
    });

    it('migrates callbacks passed by reference', async () => {
      await verifyExact(
        imp +
          `const x = tapResponse(this.onNext, this.onError);\nconst y = tapResponse(handleNext, (e) => log(e), onDone);\n`,
        imp +
          `const x = tapResponse({ next: this.onNext, error: this.onError });\nconst y = tapResponse({ next: handleNext, error: (e) => log(e), complete: onDone });\n`
      );
    });

    it('migrates an aliased import', async () => {
      await verifyExact(
        `import { tapResponse as tr } from '@ngrx/operators';\nconst x = tr(() => a(), () => b());\n`,
        `import { tapResponse as tr } from '@ngrx/operators';\nconst x = tr({ next: () => a(), error: () => b() });\n`
      );
    });

    it('leaves the other @ngrx/operators imports alone', async () => {
      const input = `import { concatLatestFrom } from '@ngrx/operators';\nconst x = concatLatestFrom(() => a(), () => b());\n`;
      await verifyExact(input, input);
    });

    it('leaves a call with a spread argument alone', async () => {
      const input = imp + `const x = tapResponse(...handlers, () => b());\n`;
      await verifyExact(input, input);
    });
  });
});
