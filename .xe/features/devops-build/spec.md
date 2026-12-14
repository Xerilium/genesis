---
id: devops-build
title: DevOps Build
description: CI quality gates, package builds, and the semver version every build carries
dependencies: [devops-platform, docs-site]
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
  - **FR:ci.gates.spec** (P1): CI workflow MUST run `npx catalyst check` and fail on any finding
  - **FR:ci.gates.skip** (P2): CI workflow MUST skip a package gate when the package defines no script for it
- **FR:ci.timeout** (P2): CI workflow MUST bound every job to 15 minutes or less
- **FR:ci.permissions** (P1): CI workflow MUST request read-only repository permission
- **FR:ci.pin** (P1): CI workflow MUST pin every third-party action to a full commit SHA
- **FR:ci.check** (P1): CI workflow MUST report all gate results as one aggregate check named `check`
  - **FR:ci.check.fail** (P1): CI workflow MUST fail the aggregate check when any gate did not succeed
  - **FR:ci.check.required** (P1): Repository ruleset MUST keep the aggregate check as the only required status check on `main`
    > - @req FR:devops-platform/protect.ruleset.checks
- **FR:ci.output** (P2): Check result (string) — pass or fail, with the step name of the first failing gate

### FR:build: Build packages

Product Engineer needs each package built the same way locally and in CI so that the output matches what is published.

- **FR:build.@script** (P1): Interface: `pnpm -r build` from the repository root
- **FR:build.input** (P2):
  - Package sources (files) — read by each package build script
  - Lockfile (file) — `pnpm-lock.yaml`
- **FR:build.order** (P1): Root build script MUST build each package after the workspace packages it depends on
- **FR:build.deterministic** (P2): Package build script MUST produce the same output from the same sources and lockfile
- **FR:build.fail** (P1): Root build script MUST exit non-zero when any package build fails
- **FR:build.ignore** (P2): `.gitignore` MUST exclude `dist/` folders
- **FR:build.output** (P1): Package build (files) — written to that package's `dist/` folder

### FR:docs: Build the docs site

Product Engineer needs one build command so that the site folder always matches its sources.

- **FR:docs.@script** (P1): Interface: `pnpm docs:build`
- **FR:docs.input** (P1):
  - Page definitions (files) — one per site page
  - Design-language sections (files) — the sections each page shows
- **FR:docs.generate** (P1): Build script MUST generate every page and the search index from its sources
  > - @req FR:docs-site/browse.search.index
- **FR:docs.nojekyll** (P2): Build script MUST write a `.nojekyll` file to the site folder
- **FR:docs.sync** (P1): Build script MUST produce the same output from the same sources
- **FR:docs.output** (P1): Site folder — pages, assets, search index, and hosted CSS

### FR:version: Version every build

Product Engineer needs every build to carry one semver version so that anyone can tell which release they run.

- **FR:version.source** (P1): Package manifest MUST hold the package version in its `version` field
- **FR:version.semver** (P1): Package manifest version MUST be valid semantic versioning
- **FR:version.stamp** (P2): Package build script MUST write the version into the package build output
- **FR:version.tag** (P1): Release workflow MUST tag each release `v` followed by the package version
- **FR:version.check** (P1): CI workflow MUST fail when a package version is not valid semver

## Data Model

None

## Architecture Constraints

- Gates MUST run through pnpm workspace scripts
- Every workflow job MUST set an explicit timeout and the least permissions it needs

## External Dependencies

- **`markdownlint-cli2`** — lints Markdown
- **`prettier`** — checks formatting
- **`@xerilium/catalyst`** — checks specs
