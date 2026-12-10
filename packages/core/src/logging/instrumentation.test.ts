import { readFileSync, readdirSync } from 'node:fs';
import { join, relative } from 'node:path';
import { describe, expect, it } from 'vitest';

/**
 * Guard: every emitting surface in the repository meets the instrumentation
 * standard. Source names and action names are PascalCase, and any module that
 * opens a `start` handle also terminates one somewhere in the file.
 *
 * Scans source text rather than behavior because the standard is about how
 * call sites are written; a runtime assertion could only ever see the call
 * sites a test happens to exercise.
 *
 * Deliberately a smoke guard, NOT a proof that every start handle ends. It is
 * per-module and textual: a file that opens two `.start()` handles but
 * terminates only one still passes, and template-literal sources/actions are
 * skipped entirely (the CREATE/ACTION regexes match single-quoted literals
 * only). Per-handle proof is enforced at code-review time; this catches the
 * common regression, a module that opens a span and never terminates it.
 */

// packages/core/src/logging -> repo root is four levels up.
const REPO_ROOT = join(__dirname, '..', '..', '..', '..');
const SCAN_ROOTS = ['packages/core/src'];

/** `Logger.create(context, 'Name')` with a string literal. Template literals are resolved at runtime and skipped. */
const CREATE_LITERAL = /Logger\.create\(\s*[\w.]+\s*,\s*'([^']+)'\s*\)/g;
/** `.trace('X'` / `.start('X'` / `.debug('X'` / `.warn('X'` / `.error('X'`. */
const ACTION_LITERAL = /\.(?:trace|start|debug|warn|error)\(\s*'([^']+)'/g;
/** PascalCase, optionally dotted (`App.Router`). Each segment starts uppercase. */
const PASCAL_CASE = /^[A-Z][A-Za-z0-9]*(?:\.[A-Z][A-Za-z0-9]*)*$/;

function sourceFiles(dir: string, acc: string[] = []): string[] {
  for (const entry of readdirSync(dir, { withFileTypes: true })) {
    const full = join(dir, entry.name);
    if (entry.isDirectory()) {
      if (entry.name === 'node_modules' || entry.name === 'dist' || entry.name === 'test') continue;
      sourceFiles(full, acc);
    } else if (/\.(ts|tsx)$/.test(entry.name) && !/\.test\.tsx?$/.test(entry.name)) {
      acc.push(full);
    }
  }
  return acc;
}

/** Strip comments so an action name quoted in prose isn't read as a call site. */
function code(file: string): string {
  return readFileSync(file, 'utf8')
    .replace(/\/\*[\s\S]*?\*\//g, '')
    .replace(/\/\/[^\n]*/g, '');
}

function allSources(): Array<{ rel: string; src: string }> {
  const files: Array<{ rel: string; src: string }> = [];
  for (const root of SCAN_ROOTS) {
    for (const file of sourceFiles(join(REPO_ROOT, root))) {
      files.push({ rel: relative(REPO_ROOT, file).replace(/\\/g, '/'), src: code(file) });
    }
  }
  return files;
}

function matchAll(src: string, pattern: RegExp): string[] {
  return [...src.matchAll(new RegExp(pattern.source, pattern.flags))].map((m) => m[1]!);
}

describe('instrumentation standard', () => {
  // @req FR:logging/instrument.source
  it('every Logger source is PascalCase', () => {
    const offenders: string[] = [];
    for (const { rel, src } of allSources()) {
      for (const name of matchAll(src, CREATE_LITERAL)) {
        if (!PASCAL_CASE.test(name)) offenders.push(`${rel}: Logger.create(context, '${name}')`);
      }
    }
    expect(offenders, `Logger sources MUST be PascalCase:\n${offenders.join('\n')}`).toEqual([]);
  });

  // @req FR:logging/instrument.action
  it('every action name is PascalCase', () => {
    const offenders: string[] = [];
    for (const { rel, src } of allSources()) {
      for (const action of matchAll(src, ACTION_LITERAL)) {
        if (!PASCAL_CASE.test(action)) offenders.push(`${rel}: '${action}'`);
      }
    }
    expect(
      offenders,
      `Actions MUST be PascalCase verb or noun phrases:\n${offenders.join('\n')}`,
    ).toEqual([]);
  });

  // Smoke check only: presence of SOME terminal per module, not one per handle
  // (a module with two starts and one terminal passes). See the file docblock.
  // @req FR:logging/instrument.terminal
  it('every module that opens a start handle also terminates it', () => {
    const offenders: string[] = [];
    for (const { rel, src } of allSources()) {
      if (!/\.start\(\s*'/.test(src)) continue;
      // Accept optional-chained terminals (`op?.complete?.()`) as well as plain calls.
      if (!/\??\.(?:complete|fail|cancel)(?:\?\.)?\(/.test(src)) offenders.push(rel);
    }
    expect(
      offenders,
      `A start handle MUST terminate with complete/fail/cancel on every path:\n${offenders.join('\n')}`,
    ).toEqual([]);
  });

  it('scans the core sources', () => {
    expect(SCAN_ROOTS).toEqual(['packages/core/src']);
    expect(allSources().length).toBeGreaterThan(20);
  });
});
