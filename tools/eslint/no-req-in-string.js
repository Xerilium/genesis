/**
 * ESLint rule: `@req` tags must not sit inside a string or template literal.
 *
 * Catalyst's annotation scanner (`traceability/parsers/annotation-scanner.js`)
 * extracts an `@req` tag naming `FR:…` or `NFR:…` only from comment lines
 * (`COMMENT_LINE_PATTERN`) — it deliberately skips string content to avoid
 * false positives on prose that merely mentions a requirement id. A tag
 * written inside a `describe(...)`/`it(...)` title (a string or template
 * literal) is therefore invisible to it: the tag reads as present to a human
 * scanning the test, but the requirement reports uncovered exactly as if no
 * test existed at all.
 *
 * The fix is always the same: move the tag out of the string onto its own
 * comment line directly above the statement the string sits in (the
 * `it(...)`/`describe(...)` call, typically) — `local/no-file-level-req`
 * enforces that the moved-to comment then lands on the right element.
 *
 * Scope: `packages/**` and `tools/**` (see `tools/eslint/config.js`). This rule's own
 * test (`tools/eslint/no-req-in-string.test.js`) embeds an `@req` tag naming
 * `FR:foo/bar` inside `code: \`…\`` template literals to represent SOURCE
 * TEXT under test, not a real string literal shipped anywhere, so
 * `tools/eslint/config.js` excludes that one file.
 */

const TAG = /@req\s+((?:FR|NFR):[^\s'"`]+)/g;

/**
 * The rule.
 *
 * @req FR:runtime-conventions/lint.traceability.string
 */
const rule = {
  meta: {
    type: "problem",
    docs: {
      description:
        "Disallow @req traceability tags inside string or template literals — invisible to the traceability scanner, which reads only comment lines",
    },
    schema: [],
    messages: {
      inString:
        "Move `@req {{tag}}` out of the string/template literal onto its own comment line above the code it documents (e.g. above `it(...)`/`describe(...)`). `catalyst traceability` reads a tag only from a comment line, so text inside a string is silently invisible and the requirement reports uncovered — see `.xe/engineering.md`.",
    },
  },

  create(context) {
    const sourceCode = context.sourceCode ?? context.getSourceCode();

    /**
     * Scan `node`'s own source text (not its parsed `.value`, whose escape
     * decoding would desync offsets from the file) for `@req` tags, and
     * report each one at its real line/column.
     */
    const reportTagsIn = (node) => {
      const text = sourceCode.getText(node);
      for (const match of text.matchAll(TAG)) {
        const start = node.range[0] + match.index;
        context.report({
          loc: sourceCode.getLocFromIndex(start),
          messageId: "inString",
          data: { tag: match[1] },
        });
      }
    };

    return {
      Literal(node) {
        if (typeof node.value === "string") reportTagsIn(node);
      },
      TemplateElement(node) {
        reportTagsIn(node);
      },
    };
  },
};

export default rule;
