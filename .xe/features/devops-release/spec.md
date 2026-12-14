---
id: devops-release
title: DevOps Release
description: Release prep and one gated release workflow that publishes to npm with provenance and records a GitHub release
dependencies: [devops-build, devops-deployment, devops-runner, docs-site]
---

<!-- markdownlint-disable single-title -->

# Feature: DevOps Release

## Purpose

Ship a release with its version and notes ready, its dependencies audited, and its publish traceable. A person starts every release; automation never starts one alone.

## Scenarios

### FR:prep: Prepare a release

Product Engineer needs the version and changelog ready before release so that the release confirms a known state.

- **FR:prep.@gh-action** (P1): Interface: `.github/workflows/release-prep.yml`
- **FR:prep.trigger** (P1): Release prep workflow MUST run only on manual dispatch
- **FR:prep.stable** (P1): Release prep workflow MUST remove the `-dev` identifier from the version of each released package
  > - @req FR:devops-build/version.source
- **FR:prep.bump** (P1): Release prep workflow MUST find the smallest version bump that covers the changes since the last release tag
  - A public name is a `--gen-*` property, a `gen-*` class, or a public prop.
  - **FR:prep.bump.major** (P1): Release prep workflow MUST require a major bump when a public name was removed or renamed
  - **FR:prep.bump.minor** (P2): Release prep workflow MUST require a minor bump when a value, class, or prop was added
  - **FR:prep.bump.patch** (P2): Release prep workflow MUST require a patch bump for every other change
- **FR:prep.apply** (P1): Release prep workflow MUST change the version only when the version lacks the required bump
- **FR:prep.changelog** (P1): Release prep workflow MUST add one changelog entry for the version, grouped as breaking, added, changed, and fixed
  - **FR:prep.changelog.breaking** (P1): Release prep workflow MUST list each removed or renamed public name with its replacement in the breaking group
- **FR:prep.pr** (P1): Release prep workflow MUST open one pull request on branch `xe/release-{version}` for its changes
  - **FR:prep.pr.no-merge** (P1): Release prep workflow MUST NOT merge the pull request
- **FR:prep.output** (P2): Release pull request (URL) — holds the version change and the changelog entry

### FR:release: Publish a release

Product Engineer needs one workflow that gates, publishes, and records a release so that every release follows the same steps.

- **FR:release.@gh-action** (P1): Interface: `.github/workflows/release.yml`
- **FR:release.css.@script** (P2): Interface: `build:css:site <dir>` in `@xerilium/genesis-react`, which writes `<dir>/{MAJOR.MINOR}/`, `<dir>/{MAJOR}/`, `<dir>/latest/`, and `<dir>/fonts/`
- **FR:release.trigger** (P1): Release workflow MUST run only on manual dispatch
- **FR:release.runner** (P1): Release workflow MUST run on the shared self-hosted runner pool
  > - @req FR:devops-runner/pool.labels
- **FR:release.branch** (P1): Release workflow MUST fail unless it runs on `main`
- **FR:release.gates** (P1): Release workflow MUST pass format, lint, typecheck, build, test, and spec checks before it publishes
  > - @req FR:devops-build/ci.gates
- **FR:release.audit** (P1): Release workflow MUST audit production dependencies with `pnpm audit --prod` before it publishes
  - **FR:release.audit.gate** (P1): Release workflow MUST fail when the audit finds a high or critical advisory
  - **FR:release.audit.unreadable** (P1): Release workflow MUST fail when the audit cannot read the advisories
  - **FR:release.audit.dev** (P2): Release workflow MUST report advisories in development dependencies as warnings, outside the gate
- **FR:release.blockers** (P1): Release workflow MUST fail when an open issue or pull request carries the label `Release: Blocker`
- **FR:release.changelog** (P1): Release workflow MUST fail when the changelog has no entry for the version
  > - @req FR:prep.changelog
- **FR:release.version** (P1): Release workflow MUST read the version from the package `package.json`
  > - @req FR:devops-build/version.source
  - **FR:release.version.published** (P1): Release workflow MUST fail before publish when that version is already on npm
  - **FR:release.version.tag** (P1): Release workflow MUST fail before publish when the release tag already exists
- **FR:release.order** (P1): Release workflow MUST run every gate before the npm publish step
- **FR:release.npm** (P1): Release workflow MUST publish the package to npm with provenance
  - **FR:release.npm.access** (P2): Release workflow MUST publish `@xerilium/*` packages with public access
  - **FR:release.npm.credential** (P1): Release workflow MUST read the npm credential from the repository secret `NPM_TOKEN`
    - **FR:release.npm.credential.scope** (P2): Release workflow MUST expose `NPM_TOKEN` only to the publish step
- **FR:release.github** (P1): Release workflow MUST create a GitHub release named for the release tag with generated notes
  > - @req FR:devops-build/version.tag
  - **FR:release.github.asset** (P1): Release workflow MUST attach the standalone CSS file as a release asset
- **FR:release.css** (P1): Release workflow MUST build the site CSS into `docs/css/{MAJOR.MINOR}`, `docs/css/{MAJOR}`, and `docs/css/latest`
  - **FR:release.css.commit** (P2): Release workflow MUST commit the site CSS to `main`
  - **FR:release.css.deploy** (P2): Release workflow MUST start the Pages workflow after it commits the site CSS
    > - @req FR:devops-deployment/pages.triggers.manual
  - **FR:release.css.immutable** (P1): `build:css:site` MUST fail when `<dir>/{MAJOR.MINOR}/` exists
    > - @req FR:docs-site/css.versions.immutable
  - **FR:release.css.skip** (P2): `build:css:site --skip-existing` MUST leave every folder unchanged and succeed when `<dir>/{MAJOR.MINOR}/` exists
  - **FR:release.css.refresh** (P1): Release workflow MUST replace the `{MAJOR}` and `latest` folders whole
    > - @req FR:docs-site/css.latest
- **FR:release.permissions** (P1): Release workflow MUST request only write access to contents, Actions, and the OIDC identity service
- **FR:release.timeout** (P2): Release workflow MUST bound its job to 20 minutes
- **FR:release.pin** (P1): Release workflow MUST pin every third-party action to a full commit SHA
  > - @req FR:devops-build/ci.pin
- **FR:release.partial** (P2): Release workflow MUST name the completed and missing steps when a run fails after the publish
- **FR:release.output** (P2): Run summary (string) — the version, npm URL, and release URL

## Data Model

None

## Architecture Constraints

None

## External Dependencies

- **npm registry** — package publishing with provenance
- **`pnpm`** — dependency audit, build, and publish
- **`npm`** — checks whether the version is already published
- **GitHub CLI** (`gh`) — blocker check, release creation, and Pages workflow dispatch
