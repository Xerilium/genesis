---
id: devops-init
title: DevOps Init
description: One-command setup of the tools an engineer needs to build, test, and ship in this repo
dependencies: []
---

<!-- markdownlint-disable single-title -->

# Feature: DevOps Init

## Purpose

Get an engineer's machine ready to build, test, and ship this repo with one command, so setup is repeatable instead of tribal knowledge.

## Scenarios

### FR:init: Install repo prerequisites

Product Engineer needs the repo prerequisites installed with one command so that the build, test, and release tooling runs on any machine.

- **FR:init.@script** (P1): Interface: `pnpm init:repo`, a TypeScript script at `scripts/init.ts`
- **FR:init.input** (P2):
  - Upgrade (boolean) – Default: false; upgrades tools that are already present
  - DryRun (boolean) – Default: false; previews actions without changing the machine
- **FR:init.node** (P1): Script MUST install Node.js 22 when it is missing
- **FR:init.pnpm** (P1): Script MUST activate pnpm through Corepack at the version the repo pins
- **FR:init.gh** (P1): Script MUST install the GitHub CLI (`gh`) when it is missing
- **FR:init.deps** (P2): Script MUST install workspace dependencies with `pnpm install --frozen-lockfile`
- **FR:init.upgrade** (P2): Script MUST skip a tool that is already present unless the `Upgrade` input is true
- **FR:init.idempotent** (P1): Script MUST make no change and raise no error when re-run after every tool is present
- **FR:init.detect** (P1): Script MUST check each tool before the install decision
  - **FR:init.detect.after** (P1): Script MUST check each tool again after any install
  - **FR:init.detect.failed** (P1): Script MUST report `Failed` when the tool is still absent after install
- **FR:init.output** (P1): Per-tool status summary, printed at the end of every run
  - **FR:init.output.states** (P1): Summary MUST report each tool as `Installed`, `Upgraded`, `Already installed`, `Would install`, or `Failed`
  - **FR:init.output.failed** (P1): Summary MUST carry the error reason for each `Failed` tool
- **FR:init.exit** (P2): Script MUST exit non-zero when any tool reports `Failed`

### Non-functional Requirements

- **NFR:init.idempotency** (P1): Script MUST produce zero changes on a second run with the same inputs

## Data Model

None

## Architecture Constraints

- Script MUST be TypeScript run through the repo's pnpm workspace, with no other scripting language.

## External Dependencies

- **Corepack** — activates the pinned pnpm version
- **GitHub CLI** (`gh`) — repository and workflow operations
