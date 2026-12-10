---
id: devops-platform
title: DevOps Platform
description: Repository branch protection and required checks, free of committed secrets
dependencies: []
---

<!-- markdownlint-disable single-title -->

# Feature: DevOps Platform

## Purpose

Define the repository protection Genesis ships from, so only reviewed and passing changes reach `main` and no secret lives in the repo.

## Scenarios

### FR:protect: Protect the default branch

Product Engineer needs the default branch protected so that only reviewed, passing changes reach `main`.

- **FR:protect.ruleset** (P1): Repository ruleset MUST require a pull request before merge to `main`
  - **FR:protect.ruleset.checks** (P1): Repository ruleset MUST require the CI `check` job to pass before merge
  - **FR:protect.ruleset.history** (P2): Repository ruleset MUST block force pushes and branch deletion on `main`
  - **FR:protect.ruleset.stale** (P3): Repository ruleset SHOULD dismiss stale approvals on new commits

### Non-functional Requirements

- **NFR:platform.no-secrets-in-repo** (P1): Repository MUST NOT hold long-lived secret material

## Data Model

None

## Architecture Constraints

None

## External Dependencies

- **GitHub rulesets** — branch protection
