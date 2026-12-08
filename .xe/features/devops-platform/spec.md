---
id: devops-platform
title: DevOps Platform
description: GitHub repository platform setup for Pages, branch protection, required checks, and npm publishing
dependencies: [devops-init]
---

<!-- markdownlint-disable single-title -->

# Feature: DevOps Platform

## Purpose

Define the repository platform Genesis ships from, so protection, Pages, and publishing are explicit, repeatable, and free of committed secrets.

## Scenarios

### FR:protect: Protect the default branch

Product Engineer needs the default branch protected so that only reviewed, passing changes reach `main`.

- **FR:protect.ruleset** (P1): Repository MUST enforce a ruleset on `main` that requires a pull request before merge
  - **FR:protect.ruleset.checks** (P1): Ruleset MUST require the CI `check` job to pass before merge
  - **FR:protect.ruleset.history** (P2): Ruleset MUST block force pushes and branch deletion
  - **FR:protect.ruleset.stale** (P3): Ruleset SHOULD dismiss stale approvals on new commits
- **FR:protect.apply** (P2): Repository maintainer MAY apply the ruleset through `gh` from a documented command
  > - @req FR:devops-init/init.gh

### FR:pages: Publish the docs site

Product Engineer needs the docs site published through GitHub Pages so that the latest approved docs are always live.

- **FR:pages.env** (P1): Repository MUST use the `github-pages` environment, with Pages source set to GitHub Actions
- **FR:pages.deploy** (P1): Workflow MUST deploy through `actions/deploy-pages`
- **FR:pages.branches** (P2): Environment MUST allow deployment from `main` only
- **FR:pages.permissions** (P1): Deploy job MUST request `pages: write` and `id-token: write` and no more

### FR:publish: Publish packages to npm

Product Engineer needs `@xerilium/*` packages published with provenance so that consumers can verify where a package came from.

- **FR:publish.provenance** (P1): Release workflow MUST publish with `--provenance` and `id-token: write`
- **FR:publish.access** (P2): Release workflow MUST publish `@xerilium/*` packages with public access
- **FR:publish.credential** (P1): Release workflow MUST read the npm credential from the repository secret `NPM_TOKEN`
  - **FR:publish.credential.scope** (P2): Release workflow MUST expose `NPM_TOKEN` only to the publish step
- **FR:publish.trigger** (P2): Release workflow MUST run only on manual dispatch from `main`
- **FR:publish.gates** (P1): Release workflow MUST pass format, lint, build, and test before it publishes

### Non-functional Requirements

- **NFR:platform.no-secrets-in-repo** (P1): Repository MUST NOT hold long-lived secret material
- **NFR:platform.idempotency** (P2): Any script in this feature MUST produce zero changes on a second run with the same inputs

## Data Model

None

## Architecture Constraints

- Platform settings that live outside the repo MUST have a documented command or doc, so a maintainer can rebuild them.

## External Dependencies

- **GitHub Pages and rulesets** — hosting and branch protection
- **npm registry** — package publishing with provenance
