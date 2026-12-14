/**
 * ESLint rule: traceability tags must sit on the code they describe.
 *
 * Catalyst states this rule at `playbooks/actions/feature-test.md`: put the
 * `@req FR:{id}` annotation in the doc comment of the test function, not at
 * class or file level. That text reaches an agent ONLY inside a `/catalyst:*`
 * workflow, and it is worded for tests. Ad-hoc edits, PR sweeps, and
 * subagents run with no Catalyst context at all and reintroduce file-header
 * blocks faster than a manual sweep clears them.
 *
 * Lint needs no such context: it runs on every `pnpm lint` and in CI. This is
 * the enforcement layer; `.xe/engineering.md` carries the prose.
 *
 * A tag is "file-level" when it sits in a comment that documents no declaration.
 * The test is attachment, applied to EVERY tagged comment in the file, not just
 * the leading run: walk forward from the comment through the contiguous run of
 * comments it belongs to, and see what that run lands on. Position in the file
 * is not the signal — a header-shaped block sitting two lines below the imports
 * documents exactly as little as one at the top, and is the shape a subagent
 * reintroduces next precisely because it reads as a header to a human.
 *
 * A run is attached when the next code piece starts on the following line (or
 * the same one). A blank line breaks the bond; `eslint-disable`/`enable`
 * directives sitting between a JSDoc and its declaration bridge the run without
 * joining it.
 *
 * A TRAILING tag is reported outright, on a separate ground: it is unreadable.
 * `export const A = 1; // @req …` sits on the element it documents, but Catalyst
 * takes a tag only off a line whose first non-space characters are a comment
 * mark (`traceability/parsers/annotation-scanner.js`, `COMMENT_LINE_PATTERN`,
 * gating `extractAnnotationsFromLine`), and this line starts with `export`. The
 * tag is dropped without a word and the requirement reports uncovered — the
 * silent loss this rule exists to close. Reading such a tag FORWARD instead gets
 * it wrong three ways, which is why it is not left to the walk: it would report
 * on the file's last line and before a blank line (nothing follows), pass
 * elsewhere only because some unrelated statement happens to follow, and go
 * silent when the trailed code is itself a header slot — making "move the header
 * tag to the end of the first import's line" a bypass.
 *
 * "Trailing" is the piece before the comment CLOSING a unit, not merely
 * sharing its line — a statement, or one of the comma/colon-separated members
 * a container is built from: a type/interface field, an object key, a class
 * field, an enum value, a JSX attribute, an array/tuple entry. A field inside
 * a type or a key inside an object is unreadable to the scanner exactly like
 * a statement is — `mode?: T; // @req …` and `export const A = 1; // @req …`
 * are the same defect wearing different syntax — so the same ground that
 * reports one reports the other. The check stops at the members a container
 * is BUILT FROM; it does not extend to the arguments a container is CALLED
 * WITH — a known, narrow gap rather than a silent one. Three shapes fall on
 * that side of the line and go unreported: a `case` label with nothing but
 * the comment after its colon (its consequent statements are a unit instead,
 * and are already covered), a tag trailing a function PARAMETER, and a tag
 * trailing a member of a multi-line union type.
 *
 * A comment after an OPENING punctuator — `it(/** … *\/, …)`, `{/* … *\/}` —
 * is inside an expression, not behind a unit, and stays excluded. Those are
 * unreadable too, but they are a separate shape that needs its own rule;
 * folding them in here would make every placement exemption in `ignores` a
 * readability exemption as well.
 *
 * Attachment alone is enough below the file's first statement, because that is
 * where the sweep puts tags: functions, consts, types, barrel re-export lines,
 * JSX elements, `it(...)` blocks.
 *
 * In first position the bar is higher, because that slot is where a header block
 * hides. Only a block directly above an EXPORTED declaration (`export function`,
 * `export const`, `export type`, `export default …`) earns the exemption — that
 * block is the export's own doc comment. Everything else in first position is a
 * header slot, because nothing there is what a requirement traces to:
 *
 *   - `import` — an import CAN be the subject of a requirement, such as a
 *     generated-JSON or generated-type import. It passes when it is not its
 *     file's first statement.
 *     First position is what disqualifies an import, not the import: there, a
 *     comment above one cannot be told apart from the file header above it. A
 *     file that genuinely leads with such an import takes the file-wide
 *     disable.
 *   - `export * from` / `export { a } from` — a barrel re-exports; the code that
 *     satisfies the requirement lives in the module being re-exported, and the
 *     tag belongs on the specific re-export line or in that module. In first
 *     position it cannot be told apart from the file header above it.
 *   - A non-exported declaration — a private `const RE = …` / `const v = …`
 *     helper. A comment above one of those is a module header, and
 *     treating it as a doc comment lets a long tag header sit unreported.
 *
 * The naive "ends before the first code piece" test is wrong in both directions:
 * in a single-export file with no imports, the exported function is the first
 * piece, so its correctly-placed JSDoc would be flagged and the only way to
 * satisfy the rule would be to bury the tag inside the function body — worse
 * code, and invisible to a reader scanning signatures; and everything past that
 * piece escaped the gate entirely.
 *
 * Escape hatch: a genuinely whole-file requirement (a barrel whose contract IS
 * the file, a rule with no module to hang it on) takes a file-wide
 * `/* eslint-disable local/no-file-level-req -- <rationale> *\/` above the header.
 * `eslint-disable-next-line` does NOT work here: reports land on each tag's own
 * line, and in a multi-line JSDoc that is never the line after the directive.
 */

const TAG = /@req\s+(FR|NFR):/;
const DIRECTIVE = /^\s*eslint-(disable|enable)/;
// A node type this suffix matches is a complete, addressable unit inside its
// container — closing one, not merely sharing its line, is what makes a
// trailing comment "trailing" rather than merely nearby. Covers statements
// and declarations, type/interface members (*Signature), enum values
// (*EnumMember), switch cases, JSX attributes, object keys (Property), and
// class fields (*Definition).
const TRAILING_UNIT =
  /(Statement|Declaration|Signature|EnumMember|SwitchCase|JSXAttribute|Property|Definition)$/;

/**
 * Can a comment run landing on the file's FIRST statement be that statement's
 * doc comment, rather than the file header? Only an exported declaration
 * qualifies — see the rule header for why an import, a re-export, and a private
 * helper are all header slots.
 */
function isDocumentable(statement) {
  if (!statement) return false;
  if (statement.type === "ExportDefaultDeclaration") return true;
  return (
    statement.type === "ExportNamedDeclaration" && statement.declaration != null
  );
}

/**
 * An array/tuple element has no dedicated node-type suffix — it can be a
 * literal, an object, a call, anything — so unlike everything `TRAILING_UNIT`
 * matches, it is identified structurally: a direct child of the list it closes.
 */
function isListEntry(node) {
  const parent = node.parent;
  if (!parent) return false;
  if (parent.type === "ArrayExpression") return parent.elements.includes(node);
  if (parent.type === "TSTupleType") return parent.elementTypes.includes(node);
  return false;
}

/**
 * Does `piece` sit at the end of a complete unit — closing it, not merely
 * inside it? Walk up while the piece is still the node's last character.
 */
function closesUnit(source, piece) {
  for (
    let current = source.getNodeByRangeIndex(piece.range[0]);
    current && current.range[1] === piece.range[1];
    current = current.parent
  ) {
    if (TRAILING_UNIT.test(current.type) || isListEntry(current)) return true;
  }
  return false;
}

/**
 * The rule.
 *
 * @req FR:runtime-conventions/lint.traceability.header
 */
const rule = {
  meta: {
    type: "problem",
    docs: {
      description:
        "Disallow @req traceability tags in a file-header comment block",
    },
    schema: [],
    messages: {
      fileLevel:
        "Move `@req {{tag}}` onto the element that implements it (function, const, JSX element, or `it(...)`). A tag in the file header traces to the file, not the code — see `.xe/engineering.md`.",
      trailing:
        "Move `@req {{tag}}` onto its own comment line above the element. `catalyst traceability` reads a tag only from a line that starts with a comment mark, so at the end of a line of code it is dropped and the requirement reports uncovered — see `.xe/engineering.md`.",
    },
  },

  create(context) {
    const source = context.sourceCode ?? context.getSourceCode();

    return {
      // `:exit`, so every node's `parent` is assigned by the time a trailing
      // comment's preceding piece is walked up to the statement it closes.
      "Program:exit"(node) {
        // A file that is nothing but comments has no code piece, and nothing to
        // attach a tag to either, so it is left alone.
        const pieces = source.ast.tokens ?? [];
        if (pieces.length === 0) return;

        // Top-level statements by start offset, so the piece a comment run lands
        // on can be resolved back to the statement it opens. A run landing
        // anywhere else is inside a body or JSX and is attached by definition.
        const statementAt = new Map(
          node.body.map((statement) => [statement.range[0], statement]),
        );
        const comments = source.getAllComments();

        /**
         * Does this comment TRAIL a unit — code on its own line, ending where
         * the comment begins? Nesting is irrelevant: a tag behind a unit
         * inside a function body is as unreadable to the scanner as one
         * behind a top-level export. What is required is that the preceding
         * piece CLOSE a unit, so a comment after an opening punctuator (`it(`,
         * a JSX `{`) is excluded — see the rule header.
         *
         * The separator is part of some node types' own range (a property
         * signature's `;`) and not others' (an object property's `,`) — a
         * parser quirk, not something worth hand-modeling per node type — so a
         * trailing `,`/`:` is tried both attached and stripped.
         */
        const trailsUnit = (comment) => {
          let previous;
          for (const piece of pieces) {
            if (piece.range[1] > comment.range[0]) break;
            previous = piece;
          }
          if (!previous || previous.loc.end.line !== comment.loc.start.line)
            return false;
          if (closesUnit(source, previous)) return true;
          if (previous.value !== "," && previous.value !== ":") return false;
          const index = pieces.findIndex(
            (piece) => piece.range[0] === previous.range[0],
          );
          const beforeSeparator = pieces[index - 1];
          return beforeSeparator != null && closesUnit(source, beforeSeparator);
        };

        /**
         * Walk forward from `index` through the contiguous run of comments it
         * belongs to and report whether that run documents a declaration. A
         * `//` doc block is several comment NODES, one per line, so the run —
         * not the single node — is what attaches.
         */
        const isAttached = (index) => {
          let end = comments[index].loc.end.line;
          for (let i = index + 1; i < comments.length; i++) {
            if (comments[i].loc.start.line > end + 1) break;
            end = comments[i].loc.end.line;
          }
          const next = pieces.find(
            (piece) => piece.range[0] >= comments[index].range[1],
          );
          // A blank line between the run and the next code breaks the bond.
          if (!next || next.loc.start.line > end + 1) return false;
          // Below the first statement, landing on code is enough. Only the
          // first-position slot has a higher bar, and only there can a run be
          // the file header.
          const statement = statementAt.get(next.range[0]);
          return statement === node.body[0] ? isDocumentable(statement) : true;
        };

        for (const [index, comment] of comments.entries()) {
          if (DIRECTIVE.test(comment.value)) continue;
          if (!TAG.test(comment.value)) continue;
          // Unreadable first: a trailing tag is on the right element and still
          // never reaches the coverage report, so it needs its own diagnosis.
          const messageId = trailsUnit(comment)
            ? "trailing"
            : isAttached(index)
              ? undefined
              : "fileLevel";
          if (!messageId) continue;

          // Report each tag line individually so `--fix`-less manual cleanup
          // has an exact line to land on, and a 30-tag header yields 30
          // actionable findings rather than one opaque one.
          const lines = comment.value.split("\n");
          lines.forEach((line, i) => {
            const match = line.match(/@req\s+((?:FR|NFR):\S+)/);
            if (!match) return;
            const lineNumber = comment.loc.start.line + i;
            context.report({
              loc: { line: lineNumber, column: 0 },
              messageId,
              data: { tag: match[1] },
            });
          });
        }
      },
    };
  },
};

export default rule;
