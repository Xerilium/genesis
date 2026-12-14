---
id: devops-workflows
title: DevOps Workflows
description: Guard test holding every workflow to the self-hosted pool, SHA-pinned actions, and failure-only artifacts
dependencies: [devops-runner]
---

<!-- markdownlint-disable single-title -->

# Feature: DevOps Workflows

## Purpose

Keep every Genesis workflow on the organization's own compute, on pinned actions, and off the full artifact quota, so a new job cannot quietly reintroduce a hosted runner, a mutable action, or an always-on upload.

## Scenarios

### FR:runner: Hold every job to the self-hosted pool

Product Engineer needs every workflow job to use the self-hosted labels so that a rename or a new job never reintroduces a hosted runner.

- **FR:runner.@test** (P1): Interface: `scripts/devops-workflows.test.ts`
- **FR:runner.labels** (P1): Guard MUST fail when any job in `.github/workflows/*.yml` has a `runs-on` other than `[self-hosted, linux, x64, xe]`
  > - @req FR:devops-runner/pool.labels
- **FR:runner.exceptions** (P1): Guard MUST permit a named set of jobs to pin a GitHub-hosted runner
  - **FR:runner.exceptions.fail** (P1): Guard MUST fail when a job outside that set pins a GitHub-hosted runner
  - **FR:runner.exceptions.untrusted** (P1): Guard MUST require each job reachable on `pull_request_target` or `workflow_run` to be in that set
    > - @req FR:devops-runner/trust.no-fork-code.base-context
- **FR:runner.fork-gate** (P1): Guard MUST fail when a pool job on a `pull_request` event lacks the same-repository gate
  > - @req FR:devops-runner/trust.no-fork-code

### FR:pin: Pin every action

Product Engineer needs every action pinned to a commit SHA so that a moved tag cannot change what CI runs.

- **FR:pin.@test** (P1): Interface: `scripts/devops-workflows.test.ts`
- **FR:pin.sha** (P1): Guard MUST fail when any `uses:` reference in a workflow is not a full 40-character commit SHA
  - **FR:pin.sha.local** (P3): Guard MUST allow a local `./` action reference
- **FR:pin.comment** (P3): Guard SHOULD fail when a pinned reference lacks a trailing version comment

### FR:artifacts: Upload build artifacts only on failure

Product Engineer needs artifacts uploaded only on failure and kept one day so that the artifact-storage quota is never exhausted.

- **FR:artifacts.@test** (P1): Interface: `scripts/devops-workflows.test.ts`
- **FR:artifacts.failure-only** (P1): Guard MUST fail when any `actions/upload-artifact` step lacks `if: failure()`
- **FR:artifacts.retention** (P1): Guard MUST fail when any `actions/upload-artifact` step does not set `retention-days: 1`
- **FR:artifacts.pages** (P3): Guard MUST exempt the `actions/upload-pages-artifact` step used for a Pages deploy

## Data Model

None

## Architecture Constraints

- Guard MUST run in the repo's standard test command, so CI enforces it on every pull request.

## External Dependencies

None
