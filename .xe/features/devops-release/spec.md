---
id: devops-release
title: DevOps Release
description: Release gates, npm publish with provenance, GitHub release, and the human-triggered release gate
dependencies: [devops-build]
---

<!-- markdownlint-disable single-title -->

# Feature: DevOps Release

## Purpose

Ship a release with its dependencies audited, its changelog ready, and its publish traceable. Humans start every release; automation never publishes alone.

## Scenarios

### FR:audit: Audit dependencies

Maintainer needs dependencies checked for known vulnerabilities so that a vulnerable package never ships.

- **FR:audit.@cli** (P1): Interface: `pnpm audit --prod`
- **FR:audit.gate** (P1): Release workflow MUST fail when the audit finds a high or critical advisory in a production dependency
- **FR:audit.dev** (P2): Release workflow MUST report advisories in development dependencies as warnings, outside the gate

### FR:publish: Publish a release

Maintainer needs to start one workflow that gates, publishes, and records a release so that every release follows the same steps.

- **FR:publish.@gh-action** (P1): Interface: `.github/workflows/release.yml`
- **FR:publish.trigger** (P1): Release workflow MUST run only on manual dispatch
- **FR:publish.runner** (P1): Release workflow MUST run on the shared self-hosted runner pool
- **FR:publish.gates** (P1): Release workflow MUST pass format, lint, typecheck, build, test, and audit before it publishes
  > - @req FR:devops-build/ci.gates
  > - @req FR:audit.gate
- **FR:publish.version** (P1): Release workflow MUST read the version from the package `package.json`
  > - @req FR:devops-build/version.source
  - **FR:publish.version.exists** (P1): Release workflow MUST fail before publish when that version is already on npm
  - **FR:publish.version.branch** (P1): Release workflow MUST fail unless it runs on `main`
- **FR:publish.npm** (P1): Release workflow MUST publish the package to npm with provenance
  - **FR:publish.npm.access** (P2): Release workflow MUST publish the package as public
- **FR:publish.permissions** (P1): Release workflow MUST request `contents: write` and `id-token: write` and no more
- **FR:publish.release** (P1): Release workflow MUST create a GitHub release named for the release tag with generated notes
  > - @req FR:devops-build/version.tag
  - **FR:publish.release.asset** (P1): Release workflow MUST attach the standalone CSS file as a release asset
- **FR:publish.css** (P1): Release workflow MUST build the site CSS into `docs/css/{MAJOR.MINOR}`, `docs/css/{MAJOR}`, and `docs/css/latest`
  - **FR:publish.css.deploy** (P2): Release workflow MUST commit the site CSS to `main` for the Pages deploy to publish
    - **FR:publish.css.deploy.run** (P2): Maintainer MUST run the Pages workflow by hand after the release
- **FR:publish.timeout** (P2): Release workflow MUST bound its job to 20 minutes
- **FR:publish.pin** (P1): Release workflow MUST pin every third-party action to a full commit SHA
- **FR:publish.output** (P2): Run summary (string) — the version, npm URL, and release URL

### FR:gate: Gate the release

Maintainer needs a release to stop unless every release condition holds so that a half-ready release never goes out.

- **FR:gate.blockers** (P1): Release workflow MUST fail when an open issue or pull request carries the label `Release: Blocker`
- **FR:gate.prep** (P1): Release workflow MUST fail when the changelog has no entry for the version
- **FR:gate.tag** (P1): Release workflow MUST fail when the release tag already exists
- **FR:gate.order** (P2): Release workflow MUST run every gate before the npm publish step
- **FR:gate.partial** (P2): Release workflow MUST name the completed and missing steps when a run fails after the publish

## Data Model

None

## Architecture Constraints

- Publish is the last step that cannot be undone; every gate runs before it
- The repository holds the npm credential as a secret; no file or log shows it

## External Dependencies

- `npm` registry, `pnpm`, `gh`
