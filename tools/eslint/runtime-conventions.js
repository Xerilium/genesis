/**
 * `no-restricted-syntax` selectors that enforce the runtime pattern: no module-level
 * mutable state, no `_reset*` exports, and no exported loose functions.
 *
 * ESLint takes one `no-restricted-syntax` array per file: a later config block that
 * matches the same file replaces this list outright. Spread it into any such block.
 */

const RESET_NAME = "/^_+reset/i";
const COLLECTIONS = "/^(Map|Set|WeakMap|WeakSet)$/";
const STATE =
  "Module state breaks isolation. Put it on a class instance or on the Context.";
const RESET =
  "Do not export a reset for tests. Build a fresh Context in each test.";
const LOOSE =
  "Do not export a loose function. Use a class, a static method of a named class, or a namespace object.";

/** A module-level declarator, plain or exported. */
const DECLARATOR = [
  "Program > VariableDeclaration > VariableDeclarator",
  "Program > ExportNamedDeclaration > VariableDeclaration > VariableDeclarator",
];

/** The value of a declarator: the init itself, or the init under a TS `as` or `satisfies`. */
const INIT = ["init", "init.expression"];

/** A collection built by `new Map()` or by `new globalThis.Map()`. */
const COLLECTION_CALLEES = [
  `callee.name=${COLLECTIONS}`,
  `callee.property.name=${COLLECTIONS}`,
];

/**
 * Selectors for a module-level `let` or `var`, plain or exported.
 *
 * @req FR:runtime-conventions/pattern.state
 * @req FR:runtime-conventions/lint.state.binding
 */
const bindingSelectors = [
  {
    selector: "Program > VariableDeclaration[kind='let']",
    message: `Module-level \`let\`. ${STATE}`,
  },
  {
    selector: "Program > VariableDeclaration[kind='var']",
    message: `Module-level \`var\`. ${STATE}`,
  },
  {
    selector:
      "Program > ExportNamedDeclaration > VariableDeclaration[kind!='const']",
    message: `Exported \`let\` or \`var\`. ${STATE}`,
  },
];

/**
 * Selectors for a `Map`, `Set`, `WeakMap`, or `WeakSet` created at module level.
 *
 * @req FR:runtime-conventions/lint.state.collection
 */
const collectionSelectors = DECLARATOR.flatMap((declarator) =>
  INIT.flatMap((init) =>
    COLLECTION_CALLEES.map((callee) => ({
      selector: `${declarator}[${init}.type='NewExpression'][${init}.${callee}]`,
      message: `Module-level Map or Set. ${STATE}`,
    })),
  ),
);

/**
 * Selectors for an empty array or empty object literal bound at module level.
 *
 * @req FR:runtime-conventions/lint.state.literal
 */
const literalSelectors = DECLARATOR.flatMap((declarator) =>
  INIT.flatMap((init) => [
    {
      selector: `${declarator}[${init}.type='ArrayExpression'][${init}.elements.length=0]`,
      message: `Module-level empty array. ${STATE}`,
    },
    {
      selector: `${declarator}[${init}.type='ObjectExpression'][${init}.properties.length=0]`,
      message: `Module-level empty object. ${STATE}`,
    },
  ]),
);

/**
 * Selectors for an export or a class member with a `_reset` prefix.
 *
 * @req FR:runtime-conventions/pattern.tests.reset
 * @req FR:runtime-conventions/lint.reset
 */
const resetSelectors = [
  {
    selector: `ExportNamedDeclaration > FunctionDeclaration[id.name=${RESET_NAME}]`,
    message: RESET,
  },
  {
    selector: `ExportNamedDeclaration > VariableDeclaration > VariableDeclarator[id.name=${RESET_NAME}]`,
    message: RESET,
  },
  {
    selector: `ExportSpecifier[exported.name=${RESET_NAME}]`,
    message: RESET,
  },
  {
    selector: `MethodDefinition[key.name=${RESET_NAME}]`,
    message: RESET,
  },
  {
    selector: `PropertyDefinition[key.name=${RESET_NAME}]`,
    message: RESET,
  },
];

/**
 * Selectors for an exported function declaration or function value. An exported object
 * whose members are functions matches none of them.
 *
 * @req FR:runtime-conventions/pattern.exports
 * @req FR:runtime-conventions/lint.loose
 * @req FR:runtime-conventions/lint.loose.namespace
 */
const looseSelectors = [
  {
    selector: "ExportNamedDeclaration > FunctionDeclaration",
    message: LOOSE,
  },
  {
    selector: "ExportDefaultDeclaration > FunctionDeclaration",
    message: LOOSE,
  },
  {
    selector: "ExportDefaultDeclaration > ArrowFunctionExpression",
    message: LOOSE,
  },
  {
    selector: "ExportDefaultDeclaration > FunctionExpression",
    message: LOOSE,
  },
  {
    selector:
      "ExportNamedDeclaration > VariableDeclaration > VariableDeclarator[init.type=/^(ArrowFunctionExpression|FunctionExpression)$/]",
    message: LOOSE,
  },
];

/**
 * Selector for an export list of local names.
 *
 * @req FR:runtime-conventions/lint.loose.list
 */
const listSelectors = [
  {
    selector: "ExportNamedDeclaration[source=null][declaration=null]",
    message:
      "Export at the declaration, not from a list. A list can export a loose function without a visible `export function`.",
  },
];

export default [
  ...bindingSelectors,
  ...collectionSelectors,
  ...literalSelectors,
  ...resetSelectors,
  ...looseSelectors,
  ...listSelectors,
];
