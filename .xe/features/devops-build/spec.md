---
id: devops-build
title: DevOps Build
description: CI quality gates, package builds, and the semver version every build carries
dependencies: [devops-platform]
---

<!-- markdownlint-disable single-title -->

# Feature: DevOps Build

## Purpose

Check and build every change the same way, so what merges is tested and what ships is a known, versioned build.

## Scenarios

### FR:ci: Check every change

Product Engineer needs every pull request and every push to `main` checked automatically so that a broken change never merges.

- **FR:ci.@gh-action** (P1): Interface: `.github/workflows/ci.yml`
- **FR:ci.triggers** (P1): CI workflow MUST run on each pull request and each push to `main`
- **FR:ci.runner** (P1): CI workflow MUST run every job on the shared self-hosted runner pool
- **FR:ci.install** (P1): CI workflow MUST install dependencies from the lockfile and fail when the lockfile is out of date
- **FR:ci.gates** (P1): CI workflow MUST run these gates on every run
  - **FR:ci.gates.lint** (P1): CI workflow MUST lint all Markdown
  - **FR:ci.gates.format** (P1): CI workflow MUST check formatting without writing changes
  - **FR:ci.gates.typecheck** (P1): CI workflow MUST type-check every package that has a typecheck script
  - **FR:ci.gates.build** (P1): CI workflow MUST build every package that has a build script
  - **FR:ci.gates.test** (P1): CI workflow MUST run the tests of every package that has a test script
- **FR:ci.gates.skip** (P2): CI workflow MUST skip a package gate when the package defines no script for it
- **FR:ci.timeout** (P2): CI workflow MUST bound every job to 15 minutes or less
- **FR:ci.permissions** (P1): CI workflow MUST request read-only repository permission
- **FR:ci.pin** (P1): CI workflow MUST pin every third-party action to a full commit SHA
- **FR:ci.check** (P1): CI workflow MUST report all gate results as one aggregate check named `check`
  - **FR:ci.check.fail** (P1): CI workflow MUST fail the aggregate check when any gate did not succeed
  - **FR:ci.check.required** (P1): CI workflow MUST keep the aggregate check as the only required status check on `main`
    > - @req FR:devops-platform/protect.ruleset.checks
- **FR:ci.output** (P2): Check summary (string) — names each failing gate

### FR:build: Build packages

Product Engineer needs each package built the same way locally and in CI so that the output matches what is published.

- **FR:build.@cli** (P1): Interface: `pnpm -r build` from the repository root
- **FR:build.input** (P2): Package sources and the lockfile
- **FR:build.order** (P1): Build MUST build each package after the workspace packages it depends on
- **FR:build.deterministic** (P2): Build MUST produce the same output from the same sources and lockfile
- **FR:build.fail** (P1): Build MUST exit non-zero when any package build fails
- **FR:build.output** (P1): Package build (files) — written to that package's `dist/` folder
  - **FR:build.output.ignored** (P2): Repository MUST NOT track `dist/` folders

### FR:version: Version every build

Product Engineer needs every build to carry one semver version so that anyone can tell which release they run.

- **FR:version.source** (P1): Each package MUST take its version from the `version` field of its `package.json`
- **FR:version.semver** (P1): Package version MUST follow semantic versioning
  - **FR:version.semver.major** (P1): Maintainer MUST raise the major version for a breaking change
    - **FR:version.semver.major.breaking** (P1): A breaking change removes or renames a `--gen-*` property, a `gen-*` class, or a public prop
  - **FR:version.semver.minor** (P2): Maintainer MUST raise the minor version when a change adds a value, class, or prop
  - **FR:version.semver.patch** (P2): Maintainer MUST raise the patch version for a fix that changes no public name
- **FR:version.stamp** (P2): Build MUST write the version into the package build output
- **FR:version.tag** (P1): Release tag MUST equal `v` followed by the package version
- **FR:version.check** (P1): CI workflow MUST fail when a version is not valid semver
  > - @req FR:ci.gates.build

## Data Model

None

## Architecture Constraints

- Gates use pnpm workspace scripts, so local runs and CI runs match
- Every workflow job has an explicit timeout and the least permissions it needs

## External Dependencies

- `pnpm`, GitHub Actions
