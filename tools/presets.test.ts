import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { resolveConfig } from 'prettier';
import { describe, expect, it } from 'vitest';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const PRESETS = path.join(ROOT, 'packages/tsconfig');

type Preset = {
  extends?: string;
  compilerOptions: Record<string, unknown>;
};

function preset(name: string): Preset {
  return JSON.parse(fs.readFileSync(path.join(PRESETS, `${name}.json`), 'utf8')) as Preset;
}

describe('tsconfig presets', () => {
  // @req FR:runtime-conventions/tooling.tsconfig.base
  it('base turns on strict mode, ES2022, bundler resolution, and unchecked-index safety', () => {
    const { compilerOptions } = preset('base');
    expect(compilerOptions).toMatchObject({
      strict: true,
      target: 'ES2022',
      moduleResolution: 'Bundler',
      noUncheckedIndexedAccess: true,
    });
  });

  // @req FR:runtime-conventions/tooling.tsconfig.browser
  it('browser extends base with the DOM libraries', () => {
    const browser = preset('browser');
    expect(browser.extends).toBe('./base.json');
    expect(browser.compilerOptions['lib']).toEqual(['ES2022', 'DOM', 'DOM.Iterable']);
  });

  // @req FR:runtime-conventions/tooling.tsconfig.node
  it('node extends base with Node types', () => {
    const node = preset('node');
    expect(node.extends).toBe('./base.json');
    expect(node.compilerOptions['types']).toEqual(['node']);
  });

  // @req FR:runtime-conventions/tooling.tsconfig.react
  it('react extends base with the DOM libraries and the react-jsx transform', () => {
    const react = preset('react');
    expect(react.extends).toBe('./base.json');
    expect(react.compilerOptions['lib']).toEqual(['ES2022', 'DOM', 'DOM.Iterable']);
    expect(react.compilerOptions['jsx']).toBe('react-jsx');
  });

  // @req FR:runtime-conventions/tooling.tsconfig
  it('exports each preset from the package', () => {
    const pkg = JSON.parse(fs.readFileSync(path.join(PRESETS, 'package.json'), 'utf8')) as {
      name: string;
      exports: Record<string, string>;
    };
    expect(pkg.name).toBe('@xerilium/genesis-tsconfig');
    expect(Object.keys(pkg.exports).sort()).toEqual([
      './base.json',
      './browser.json',
      './node.json',
      './react.json',
    ]);
  });
});

describe('prettier configuration', () => {
  // @req FR:runtime-conventions/tooling.prettier
  it('resolves one configuration for code and for packages', async () => {
    const root = await resolveConfig(path.join(ROOT, 'tools/example.ts'));
    const core = await resolveConfig(path.join(ROOT, 'packages/core/src/example.ts'));
    expect(root).toMatchObject({ singleQuote: true, printWidth: 100, trailingComma: 'all' });
    expect(core).toEqual(root);
  });

  // @req FR:runtime-conventions/tooling.prettier
  it('has no nested configuration file under packages', () => {
    const nested = (fs.readdirSync(path.join(ROOT, 'packages'), { recursive: true }) as string[])
      .filter((f) => !f.includes('node_modules'))
      .filter((f) => /(^|\/)\.prettierrc/.test(f) || /(^|\/)prettier\.config\./.test(f));
    expect(nested).toEqual([]);
  });
});
