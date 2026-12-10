# TypeScript Standards

- Strict mode on
- ES modules only
- Name files in kebab-case
- Export typed values; never export mutable state
- Format with Prettier
- Follow the runtime pattern in `.xe/features/runtime-conventions/spec.md`: no module-level mutable state, no exported loose functions, no `_reset*` exports; lint enforces it
