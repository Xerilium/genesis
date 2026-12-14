# Development Process for genesis

## Living Specification Principle

All specifications describe the desired end state, not a chronological log of changes.

- `spec.md` contains timeless requirements applicable to any future implementation
- When requirements change, update specs to reflect the new desired state (not a diff)
- Write as if building from scratch — use "Create", "Implement", not "Modify", "Update"

## Spec-First Development

Every change starts with a spec. Before writing code:

1. Ensure the relevant feature spec(s) in `.xe/features/{feature-id}/spec.md` are up to date
2. Get design approval via plan mode before implementation begins
3. Human review gates exist at spec finalization and PR review

## Test-Driven Development

Follow the full TDD cycle for every change:

1. **Write failing tests** — Cover all FRs, NFRs, and architecture constraints from the spec. Annotate each test with `@req FR:{feature-id}/{requirement-id}` for traceability.
2. **Verify tests fail** — Run the test suite to confirm new tests fail for the right reasons. If a test passes before implementation, it isn't testing new behavior.
3. **Implement the feature** — Write the minimum code to make tests pass.
4. **Verify tests pass** — Run the full test suite. Ideally, no test modifications are needed — if tests must change, justify why.
5. **Validate traceability** — Run traceability analysis to confirm all spec requirements have `@req` coverage.

## Branching

- `xe/{rollout-id}` for Catalyst-executed work
- `features/{name}` for shared multi-author work
- `{username}/{name}` for solo human work

PRs target `dev`; `main` holds releases. See `.xe/process/branching.md` for PR titles, merge methods, releases, and hotfixes.

## Feature Documentation

Each feature in `.xe/features/{feature-id}/` contains:

- **`spec.md`** — Requirements: Purpose, scenarios (FRs), architecture constraints, dependencies

Active work is tracked in `.xe/rollouts/rollout-{id}.md` — ephemeral files deleted when complete.

## Quality Standards

### Code Quality

- Comprehensive documentation on public functions
- Parameter validation at system boundaries
- Consistent error handling patterns per project conventions
- Naming conventions per `.xe/standards/`

### Validation

- Format all files
- Run linting checks (zero critical issues)
- Execute all tests per package (no failures)
- `npx catalyst traceability {feature-id}` — all spec requirements have `@req` coverage
- Code coverage per `.xe/engineering.md` targets

### Security and Performance

- Validate every values file against the DTCG schema before use
- Generated output stays small and has no runtime dependencies

## Testing Strategy

### Value Testing

- Every text and background pair meets WCAG AA in light and dark
- Light and dark define the same value names
- Value names are pinned; a rename fails a test
- Generated outputs match the values source

### Content Testing

- Terms in specs and examples match the terms in `.xe/standards/content.md`
- Example messages follow the message rules in `.xe/standards/content.md`

### Component Testing

- Each component renders every state in light and dark
- Components use foundation values only, never raw values

### Continuous Integration

- Automated testing on changes
- Automated linting for code quality
- Automated formatting for consistency
