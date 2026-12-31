# System Architecture for Genesis

## Overview

Defines the technical architecture for Genesis: Technology choices, structure, and integration patterns. Feature specs are in `.xe/features`.

For engineering principles, see [`.xe/engineering.md`](engineering.md).

For the development process, see [`.xe/process/development.md`](process/development.md).

## Technology Stack

### Development Technologies

| Aspect            | Details                                                         |
| ----------------- | --------------------------------------------------------------- |
| Languages         | JSON for values; TypeScript for build tools; others per package |
| Dev Env           | pnpm workspace (Node 22)                                        |
| AI Coding         | Claude Code with Catalyst                                       |
| Test Framework    | Chosen per package                                              |
| DevOps Automation | GitHub Actions                                                  |
| Distribution      | Open-source packages                                            |

## Repository Structure

A pnpm monorepo. Each package owns its language and toolchain.

```text
genesis/
├── packages/   # One folder per package; each has its own toolchain
├── tools/      # Shared lint rules, guard tests, and test setup
├── .xe/        # Catalyst product docs, specs, standards, and process
└── pnpm-workspace.yaml
```

## Technical Architecture Patterns

### Runtime Packages

Config, logging, errors, and i18n ship as runtime packages. They share one config layer and one message model.

All runtime code follows one pattern, defined in [`runtime-conventions`](features/runtime-conventions/spec.md): classes and namespace objects, one `Context` built once by `Genesis.create`, no module-level mutable state, and no exported loose functions. `@xerilium/genesis-core` (`packages/core`) holds the `Context`. Each area lives under `packages/core/src/<area>/` and registers its service as a slot.
