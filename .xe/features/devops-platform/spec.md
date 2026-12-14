---
id: devops-platform
title: DevOps Platform
description: Repository branch protection and required checks, free of committed secrets
dependencies: []
---

<!-- markdownlint-disable single-title -->

# Feature: DevOps Platform

## Purpose

Define the repository protection that keeps unreviewed and failing changes off `main` and secrets out of the repo. Ends at the repository settings; runners, builds, and releases live in other features.

## Scenarios

### FR:protect: Protect the default branch

Product Engineer needs the default branch protected so that only reviewed, passing changes reach `main`.

- **FR:protect.ruleset** (P1): Repository ruleset MUST require a pull request before merge to `main`
  - **FR:protect.ruleset.checks** (P1): Repository ruleset MUST require the CI `check` job to pass before merge
  - **FR:protect.ruleset.history** (P2): Repository ruleset MUST block force pushes and branch deletion on `main`
  - **FR:protect.ruleset.stale** (P3): Repository ruleset SHOULD dismiss stale approvals on new commits

### FR:verify: Verify the repository settings

Product Engineer needs one command that checks the repository settings so that a drifted setting shows up before a change merges.

- **FR:verify.@script** (P2): Interface: `pnpm check:platform`
- **FR:verify.input** (P2): Repository (string?) — `owner/name`; default: the current `gh` repository
- **FR:verify.ruleset** (P2): Script MUST fail when the `main` ruleset lacks any rule that `protect.ruleset` requires
  > - @req FR:protect.ruleset
- **FR:verify.exit** (P2): Script MUST exit non-zero when it cannot read the ruleset
- **FR:verify.output** (P3): Check result (string) — one line per rule with pass or fail

### Non-functional Requirements

- **NFR:platform.no-secrets-in-repo** (P1): CI workflow MUST fail when a tracked file holds a long-lived secret

## Data Model

None

## Architecture Constraints

None

## External Dependencies

- **GitHub rulesets** — branch protection
- **GitHub CLI (`gh`)** — reads the ruleset
