import * as fs from 'fs';
import * as path from 'path';

const distDir = path.join(process.cwd(), 'dist/modules/schematics');

// The built package's manifest names its entry point and its declarations,
// which must both exist. Registered only when the package has already been
// built: the manifest read happens at collection time, so running it
// unconditionally would throw on a fresh checkout (this Vitest has no
// `describe.skipIf`).
if (fs.existsSync(distDir)) {
  describe('published package', () => {
    const manifest = JSON.parse(
      fs.readFileSync(path.join(distDir, 'package.json'), 'utf8')
    ) as { main: string; types: string };

    it('should ship the file its main field names', () => {
      expect(fs.existsSync(path.join(distDir, manifest.main))).toBe(true);
    });

    it('should ship the declarations its types field names', () => {
      expect(fs.existsSync(path.join(distDir, manifest.types))).toBe(true);
    });
  });
}

// The build compiles only this package: schematics-core is a project
// reference, built by its own target, so no compiled file lands next to its
// sources (#478).
describe('schematics-core sources', () => {
  it('should hold no compiled output', () => {
    const root = path.join(process.cwd(), 'modules/schematics-core');
    const compiled = (fs.readdirSync(root, { recursive: true }) as string[])
      .filter((file) => !file.split(/[\\/]/).includes('node_modules'))
      .filter((file) => /\.(js|js\.map|d\.ts)$/.test(file));
    expect(compiled).toEqual([]);
  });
});
