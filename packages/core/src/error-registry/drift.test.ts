// `generated/codes.ts` and `generated/codes.json` are NOT covered here — the
// `generated` folder is gitignored and rebuilt by the package's `build:codes`
// script before every build, typecheck, and test run, so there is no committed
// copy to drift. `locales/en/errors.json` is committed, so it needs this gate.
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { describe, expect, it } from 'vitest';
import { LocalesGenerator } from './generate-locales.js';
import { EntryParser } from './parse-entry.js';

const __filename = fileURLToPath(import.meta.url);
const PACKAGE_ROOT = path.resolve(path.dirname(__filename), '..', '..');
const CODES_DIR = path.join(PACKAGE_ROOT, 'codes');
const LOCALES_DIR = path.join(PACKAGE_ROOT, 'locales', 'en');

function loadEntries() {
  return fs
    .readdirSync(CODES_DIR)
    .filter((f) => f.endsWith('.md'))
    .map((file) => {
      const raw = fs.readFileSync(path.join(CODES_DIR, file), 'utf-8');
      return EntryParser.parseEntry(raw, file);
    });
}

function readCommitted(p: string): string {
  // Normalize line endings so a Windows checkout (CRLF) compared against
  // generator output (LF) doesn't false-fail.
  return fs.readFileSync(p, 'utf-8').replace(/\r\n/g, '\n');
}

describe('Core registry drift gate', () => {
  const entries = loadEntries();

  /** @req FR:error-registry/build.drift */
  it('committed locales/en/errors.json matches the generated locale catalog', () => {
    const expected = LocalesGenerator.generate(entries);
    const committed = readCommitted(path.join(LOCALES_DIR, 'errors.json'));
    if (committed !== expected) {
      throw new Error(
        'packages/core/locales/en/errors.json is stale.\n' +
          'Run `pnpm -F @xerilium/genesis-core run build:codes` and commit the result.',
      );
    }
    expect(committed).toBe(expected);
  });
});
