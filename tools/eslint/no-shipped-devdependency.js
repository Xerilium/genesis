/**
 * ESLint rule: shipped source may only import a package declared in its own
 * workspace's `dependencies` or `peerDependencies` — never `devDependencies`.
 *
 * A bundler ships whatever `src/` imports, so a runtime library wrongly
 * declared as a devDependency would ship while a dependency audit reads it as
 * development-scope.
 *
 * A type-only import/export erases at compile time and never ships — flagging
 * one would force it into `dependencies`, which then makes an audit
 * read its advisories as runtime-scope for a tool that never ships (the
 * inverse of the gap this rule closes). Only the `node:`-prefixed form of a
 * builtin is exempt: a bare name (`buffer`, `events`, …) resolves to an
 * installed npm package of the same name in a Vite/webpack bundle, so it must
 * go through the same dependency check as any other package.
 */

import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const REPO_ROOT = path.resolve(
  path.dirname(fileURLToPath(import.meta.url)),
  "..",
  "..",
);

// Matches the package folder of a shipped source file: `packages/<name>/src/`.
const SRC_FILE = /(?:^|\/)(packages\/[^/]+)\/src\//;

const allowedCache = new Map();

function allowedPackages(packageJsonPath) {
  const cached = allowedCache.get(packageJsonPath);
  if (cached) return cached;
  const pkg = JSON.parse(fs.readFileSync(packageJsonPath, "utf8"));
  const allowed = new Set([
    pkg.name,
    ...Object.keys(pkg.dependencies ?? {}),
    ...Object.keys(pkg.peerDependencies ?? {}),
  ]);
  allowedCache.set(packageJsonPath, allowed);
  return allowed;
}

/**
 * The npm package name a bare import specifier resolves to, or null when it isn't a package import.
 * A `node:` specifier is never a package import.
 *
 * @req FR:runtime-conventions/lint.dependency.builtin
 */
function packageName(specifier) {
  if (
    specifier.startsWith(".") ||
    specifier.startsWith("/") ||
    specifier.startsWith("node:")
  )
    return null;
  const firstSegment = specifier.split("/")[0];
  return specifier.startsWith("@")
    ? specifier.split("/").slice(0, 2).join("/")
    : firstSegment;
}

/**
 * True when a declaration (or every one of its specifiers) is type-only and therefore erased at compile time.
 *
 * @req FR:runtime-conventions/lint.dependency.types
 */
function isTypeOnly(node) {
  if (node.importKind === "type" || node.exportKind === "type") return true;
  return (
    (node.specifiers?.length ?? 0) > 0 &&
    node.specifiers.every(
      (s) => s.importKind === "type" || s.exportKind === "type",
    )
  );
}

/**
 * The rule.
 *
 * @req FR:runtime-conventions/lint.dependency
 */
const rule = {
  meta: {
    type: "problem",
    docs: {
      description:
        "Disallow a shipped-source import of a package absent from that workspace's dependencies/peerDependencies",
    },
    schema: [
      {
        type: "object",
        properties: { root: { type: "string" } },
        additionalProperties: false,
      },
    ],
    messages: {
      notDeclared:
        '"{{name}}" is not in {{packageJson}}\'s dependencies or peerDependencies — a devDependency ships in the bundle here and reads as development-scope to a dependency audit.',
    },
  },

  create(context) {
    const filename = (context.filename ?? context.getFilename()).replace(
      /\\/g,
      "/",
    );
    const match = SRC_FILE.exec(filename);
    if (!match) return {};
    const root = context.options[0]?.root ?? REPO_ROOT;
    const workspace = { packageJson: `${match[1]}/package.json` };
    const allowed = allowedPackages(path.join(root, workspace.packageJson));

    function check(sourceNode) {
      if (
        !sourceNode ||
        sourceNode.type !== "Literal" ||
        typeof sourceNode.value !== "string"
      )
        return;
      const name = packageName(sourceNode.value);
      if (!name || allowed.has(name)) return;
      context.report({
        node: sourceNode,
        messageId: "notDeclared",
        data: { name, packageJson: workspace.packageJson },
      });
    }

    return {
      ImportDeclaration: (node) => !isTypeOnly(node) && check(node.source),
      ImportExpression: (node) => check(node.source),
      ExportNamedDeclaration: (node) => !isTypeOnly(node) && check(node.source),
      ExportAllDeclaration: (node) => !isTypeOnly(node) && check(node.source),
    };
  },
};

export default rule;
