// Finds tracked files that hold a long-lived secret.
import { readFileSync } from "node:fs";
import { join } from "node:path";

export const SECRET_PATTERNS: RegExp[] = [
  /-----BEGIN [A-Z ]*PRIVATE KEY-----/,
  /\bgh[pousr]_[A-Za-z0-9]{36,}\b/,
  /\bgithub_pat_[A-Za-z0-9_]{22,}/,
  /\bnpm_[A-Za-z0-9]{36}\b/,
  /\bAKIA[0-9A-Z]{16}\b/,
  /\bxox[abprs]-[A-Za-z0-9-]{10,}/,
  /\bsk-[A-Za-z0-9]{32,}\b/,
];

const SECRET_FILES = /(^|\/)\.env(\.(?!example$).*)?$|\.(pem|p12|pfx)$/;

/**
 * Returns each tracked file name or content line that looks like a long-lived secret.
 * @req NFR:devops-platform/platform.no-secrets-in-repo
 */
export function findSecrets(
  files: string[],
  read: (file: string) => string = (f) => readFileSync(f, "utf8"),
  base = "",
): string[] {
  const hits: string[] = [];
  for (const file of files) {
    if (SECRET_FILES.test(file)) hits.push(file);
    let text: string;
    try {
      text = read(join(base, file));
    } catch {
      continue;
    }
    for (const p of SECRET_PATTERNS)
      if (p.test(text)) hits.push(`${file} ${p}`);
  }
  return hits;
}
