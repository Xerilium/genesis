/**
 * `no-restricted-syntax` selectors that enforce the runtime pattern: no module-level
 * mutable state, no `_reset*` exports, and no exported loose functions.
 *
 * ESLint takes one `no-restricted-syntax` array per file: a later config block that
 * matches the same file replaces this list outright. Spread it into any such block.
 */

const RESET_NAME = '/^_+reset/i';
const COLLECTIONS = '/^(Map|Set|WeakMap|WeakSet)$/';
const STATE = 'Module state breaks isolation. Put it on a class instance or on the Context.';
const RESET = 'Do not export a reset for tests. Build a fresh Context in each test.';
const LOOSE =
  'Do not export a loose function. Use a class, a static method of a named class, or a namespace object.';

export default [
  {
    selector: "Program > VariableDeclaration[kind='let']",
    message: `Module-level \`let\`. ${STATE}`,
  },
  {
    selector: "Program > VariableDeclaration[kind='var']",
    message: `Module-level \`var\`. ${STATE}`,
  },
  {
    selector: "Program > ExportNamedDeclaration > VariableDeclaration[kind!='const']",
    message: `Exported \`let\` or \`var\`. ${STATE}`,
  },
  {
    selector: `Program > VariableDeclaration > VariableDeclarator[init.type='NewExpression'][init.callee.name=${COLLECTIONS}]`,
    message: `Module-level Map or Set. ${STATE}`,
  },
  {
    selector: `Program > ExportNamedDeclaration > VariableDeclaration > VariableDeclarator[init.type='NewExpression'][init.callee.name=${COLLECTIONS}]`,
    message: `Module-level Map or Set. ${STATE}`,
  },
  {
    selector:
      "Program > VariableDeclaration > VariableDeclarator[init.type='ArrayExpression'][init.elements.length=0]",
    message: `Module-level empty array. ${STATE}`,
  },
  {
    selector:
      "Program > ExportNamedDeclaration > VariableDeclaration > VariableDeclarator[init.type='ArrayExpression'][init.elements.length=0]",
    message: `Module-level empty array. ${STATE}`,
  },
  {
    selector:
      "Program > VariableDeclaration > VariableDeclarator[init.type='ObjectExpression'][init.properties.length=0]",
    message: `Module-level empty object. ${STATE}`,
  },
  {
    selector:
      "Program > ExportNamedDeclaration > VariableDeclaration > VariableDeclarator[init.type='ObjectExpression'][init.properties.length=0]",
    message: `Module-level empty object. ${STATE}`,
  },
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
  {
    selector: 'ExportNamedDeclaration > FunctionDeclaration',
    message: LOOSE,
  },
  {
    selector: 'ExportDefaultDeclaration > FunctionDeclaration',
    message: LOOSE,
  },
  {
    selector: 'ExportDefaultDeclaration > ArrowFunctionExpression',
    message: LOOSE,
  },
  {
    selector: 'ExportDefaultDeclaration > FunctionExpression',
    message: LOOSE,
  },
  {
    selector:
      'ExportNamedDeclaration > VariableDeclaration > VariableDeclarator[init.type=/^(ArrowFunctionExpression|FunctionExpression)$/]',
    message: LOOSE,
  },
];
