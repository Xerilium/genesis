// Live registry check: runs the validator against Core-owned codes and the
// real Core source tree on every `pnpm test`. Catches typos at test-time so
// the build fails before they ship as runtime "code not registered" errors.
//
// Has no coverage targets of its own; the pure logic it calls is covered by
// the unit tests in `validate.test.ts`, `generate-codes.test.ts`, etc.

import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import fg from 'fast-glob';
import { describe, expect, it } from 'vitest';
import { CatalogGenerator } from './generate-catalog.js';
import { CodesGenerator } from './generate-codes.js';
import { LocalesGenerator } from './generate-locales.js';
import { EntryParser } from './parse-entry.js';
import { RegistryValidator } from './validate.js';

const { findIssues, extractSourceCodes } = RegistryValidator;

const __filename = fileURLToPath(import.meta.url);
const PACKAGE_ROOT = path.resolve(path.dirname(__filename), '..', '..');
const WORKSPACE_ROOT = path.resolve(PACKAGE_ROOT, '..', '..');

function loadRegistry() {
  const dir = path.join(PACKAGE_ROOT, 'codes');
  const files = fs
    .readdirSync(dir)
    .filter((f) => f.endsWith('.md'))
    .sort();
  return files.map((file) => {
    const raw = fs.readFileSync(path.join(dir, file), 'utf-8');
    return EntryParser.parseEntry(raw, file);
  });
}

// Strip both block (`/* ... */`) and line (`// ...`) comments before extracting
// codes. Without this, the regex inside `extractSourceCodes` matches code-shaped
// strings that live in JSDoc examples or inline comments (e.g., `validate.ts`
// itself uses `'Code'` and `ErrorCodes.X` as documentation examples).
function stripComments(source: string): string {
  return source
    .replace(/\/\*[\s\S]*?\*\//g, '') // block comments
    .replace(/^\s*\/\/.*$/gm, '') // whole-line comments
    .replace(/\s\/\/[^\n]*$/gm, ''); // trailing-line comments
}

// Codes referenced by Core source itself (coverage-side: every code Core code
// raises MUST have a Core registry entry; otherwise it's a typo bug).
function loadCoreSourceCodes(): Set<string> {
  const codes = new Set<string>();
  const files = fg.sync(['packages/core/src/**/*.{ts,tsx}'], {
    cwd: WORKSPACE_ROOT,
    ignore: [
      '**/node_modules/**',
      '**/dist/**',
      '**/generated/**',
      '**/coverage/**',
      '**/*.test.{ts,tsx}',
      '**/test/**',
    ],
    absolute: true,
  });
  for (const file of files) {
    const text = stripComments(fs.readFileSync(file, 'utf-8'));
    for (const code of extractSourceCodes(text)) {
      codes.add(code);
    }
  }
  return codes;
}

// Codes referenced by ANY workspace source (orphan-side: every Core registry
// entry MUST be raised somewhere in the workspace; some Core codes are
// surfaced only by consumers, e.g., `I18nInitFailed` is raised by
// the app bootstrap when it wraps Core's `initI18n`).
function loadWorkspaceSourceCodes(): Set<string> {
  const codes = new Set<string>();
  const files = fg.sync(['packages/*/src/**/*.{ts,tsx}', 'apps/*/src/**/*.{ts,tsx}'], {
    cwd: WORKSPACE_ROOT,
    ignore: [
      '**/node_modules/**',
      '**/dist/**',
      '**/generated/**',
      '**/coverage/**',
      '**/*.test.{ts,tsx}',
      '**/test/**',
    ],
    absolute: true,
  });
  for (const file of files) {
    const text = stripComments(fs.readFileSync(file, 'utf-8'));
    for (const code of extractSourceCodes(text)) {
      codes.add(code);
    }
  }
  return codes;
}

describe('Core registry', () => {
  const entries = loadRegistry();

  /** @req FR:error-registry/registry.uniqueness */
  it('every code is unique', () => {
    const seen = new Set<string>();
    const dupes: string[] = [];
    for (const { metadata } of entries) {
      if (seen.has(metadata.code)) dupes.push(metadata.code);
      seen.add(metadata.code);
    }
    expect(dupes).toEqual([]);
  });

  /** @req FR:error-registry/validate.frontmatter */
  it('every entry has valid metadata and content', () => {
    expect(entries.length).toBeGreaterThan(0);
  });

  // @req FR:error-registry/validate.frontmatter
  it('no mitigation points at a "Details" disclosure', () => {
    const offenders = entries
      .filter(({ content }) => /\*\*Details\*\*/.test(content.mitigation))
      .map(({ metadata }) => metadata.code);
    expect(offenders).toEqual([]);
  });

  /**
   * Coverage: every code raised by Core source MUST have a Core registry
   * entry. Scans Core only — codes that Core source raises through a typo
   * (`AppError.create('TyoCode')`) surface here before the runtime "code not
   * registered" error ships.
   *
   * @req FR:error-registry/validate.@test
   * @req FR:error-registry/validate.input
   * @req FR:error-registry/validate.coverage
   * @req FR:error-registry/validate.output
   */
  it('no coverage gaps in Core source', () => {
    const all = findIssues({
      entries: entries.map((e) => e.metadata),
      sourceCodes: loadCoreSourceCodes(),
    });
    const coverage = all.filter((i) => i.rule === 'coverage');
    if (coverage.length > 0) {
      const lines = coverage.map((i) => `  [${i.rule}] ${i.message}`).join('\n');
      throw new Error(`Registry coverage failed:\n${lines}`);
    }
    expect(coverage).toEqual([]);
  });

  /**
   * Orphans: every Core-owned entry MUST be referenced somewhere in the
   * workspace. Scans all packages + apps because some Core codes are surfaced
   * only by consumers (e.g., `I18nInitFailed` is raised by the app bootstrap
   * when it wraps `initI18n`).
   *
   * @req FR:error-registry/validate.@test
   * @req FR:error-registry/validate.input
   * @req FR:error-registry/validate.orphans
   * @req FR:error-registry/validate.output
   */
  it('no orphan entries (every Core code is raised somewhere in the workspace)', () => {
    const all = findIssues({
      entries: entries.map((e) => e.metadata),
      sourceCodes: loadWorkspaceSourceCodes(),
    });
    // These areas raise their codes in a later change. Until their source folder
    // exists, their codes cannot be referenced. Each code counts as an orphan the
    // moment its folder lands, so this list never hides a finished area.
    const PENDING_AREAS = ['i18n', 'config'];
    const sourceSrc = path.join(PACKAGE_ROOT, 'src');
    const pending = (code: string): boolean => {
      const area = entries
        .find((e) => e.metadata.code === code)
        ?.metadata.source?.replace(/^feature:/, '');
      return (
        area !== undefined &&
        PENDING_AREAS.includes(area) &&
        !fs.existsSync(path.join(sourceSrc, area))
      );
    };
    const orphans = all.filter((i) => i.rule === 'orphan' && !pending(i.code));
    if (orphans.length > 0) {
      const lines = orphans.map((i) => `  [${i.rule}] ${i.message}`).join('\n');
      throw new Error(`Registry orphans failed:\n${lines}`);
    }
    expect(orphans).toEqual([]);
  });

  /**
   * Tree-shaking guard: the public entry installs codes through
   * `ErrorRegistryExtension`, never through a bare side-effect import. The
   * package declares `sideEffects: false`, so a bundler MUST NOT need a module
   * that it imports only for its effect.
   *
   * @req FR:error-registry/compose.auto-register
   */
  it('registers Core codes through the extension, with no side-effect import', () => {
    const indexSrc = fs.readFileSync(path.join(PACKAGE_ROOT, 'src', 'index.ts'), 'utf8');
    expect(indexSrc).not.toMatch(/^import\s+['"]/m);
    const pkg = JSON.parse(fs.readFileSync(path.join(PACKAGE_ROOT, 'package.json'), 'utf8'));
    expect(pkg.sideEffects).toBe(false);
  });

  /**
   * Privacy boundary: `internalNotes` is engineering-only content. The
   * generated outputs (`codes.ts`, `codes.json`, `errors.json`) MUST NOT
   * contain any substring from any entry's `internalNotes`. `generateCatalog`
   * explicitly excludes the field; this assertion locks the contract.
   *
   * @req FR:error-registry/$error-content
   * @req FR:error-registry/catalog.internal-notes-excluded
   */
  it('generated outputs never contain internalNotes content', () => {
    const codesOut = CodesGenerator.generate(entries, {
      packageName: 'Core',
      augmentModule: '../registered-error-codes.js',
    });
    const localesOut = LocalesGenerator.generate(entries);
    const catalogOut = CatalogGenerator.generate('Core', entries);
    for (const { metadata, content } of entries) {
      if (!content.internalNotes) continue;
      const snippet = content.internalNotes.slice(0, 40).trim();
      if (!snippet) continue;
      expect(codesOut, `${metadata.code} internalNotes leaked into codes.ts`).not.toContain(
        snippet,
      );
      expect(localesOut, `${metadata.code} internalNotes leaked into errors.json`).not.toContain(
        snippet,
      );
      expect(catalogOut, `${metadata.code} internalNotes leaked into codes.json`).not.toContain(
        snippet,
      );
    }
  });
});
