---
id: devops-release
title: DevOps Release
description: Release gates, prep, npm publish with provenance, GitHub release, and the human-triggered release gate
dependencies: [devops-build, devops-platform]
---

<!-- markdownlint-disable single-title -->

# Feature: DevOps Release

## Purpose

Ship a release with its dependencies audited, its version and notes ready, and its publish traceable. Humans start every release; automation never publishes alone.

## Scenarios

### FR:audit: Audit dependencies

Maintainer needs dependencies checked for known vulnerabilities so that a vulnerable package never ships.

- **FR:audit.@cli** (P1): Interface: `pnpm audit --prod`
- **FR:audit.gate** (P1): Release workflow MUST fail when the audit finds a high or critical advisory in a production dependency
- **FR:audit.dev** (P2): Release workflow MUST report advisories in development dependencies as warnings, outside the gate
- **FR:audit.unreadable** (P1): Release workflow MUST fail when the audit cannot read the advisories
- **FR:audit.output** (P2): Run summary (string) — each failing advisory with its package and fixed version

### FR:prep: Prepare a release

Maintainer needs the version, changelog, and notes ready before release so that the release confirms a known state.

- **FR:prep.@pr** (P1): Interface: one release pull request on branch `xe/release-{version}`
- **FR:prep.input** (P2): Next version (string) — semver, set by the maintainer
- **FR:prep.bump** (P1): Release prep MUST set the next version in each released package's `package.json`
  > - @req FR:devops-build/version.source
  - **FR:prep.bump.major** (P1): Release prep MUST require a major bump for a breaking change
    - **FR:prep.bump.major.breaking** (P1): A breaking change removes or renames a `--gen-*` property, a `gen-*` class, or a public prop since the last tag
      > - @req FR:devops-build/version.semver.major
  - **FR:prep.bump.minor** (P2): Release prep MUST require at least a minor bump when the changes add a value, class, or prop
    > - @req FR:devops-build/version.semver.minor
- **FR:prep.changelog** (P1): Release prep MUST add one changelog entry for the version, grouped as breaking, added, changed, and fixed
- **FR:prep.breaking** (P1): Release prep MUST list each removed or renamed public name with its replacement in the breaking group
- **FR:prep.merge** (P1): Maintainer MUST merge the release pull request before starting the release
  - **FR:prep.merge.no-ai** (P1): Release prep MUST NOT merge the release pull request

### FR:publish: Publish a release

Maintainer needs to start one workflow that gates, publishes, and records a release so that every release follows the same steps.

- **FR:publish.@gh-action** (P1): Interface: `.github/workflows/release.yml`
- **FR:publish.trigger** (P1): Release workflow MUST run only on manual dispatch
  - **FR:publish.trigger.human** (P1): Release workflow MUST NOT run from a push, a schedule, or an AI agent
- **FR:publish.runner** (P1): Release workflow MUST run on the shared self-hosted runner pool
- **FR:publish.gates** (P1): Release workflow MUST pass format, lint, typecheck, build, test, and audit before it publishes
  > - @req FR:devops-build/ci.gates
  > - @req FR:audit.gate
- **FR:publish.version** (P1): Release workflow MUST read the version from the package `package.json`
  > - @req FR:devops-build/version.source
  - **FR:publish.version.exists** (P1): Release workflow MUST fail before publish when that version is already on npm
  - **FR:publish.version.branch** (P1): Release workflow MUST fail unless it runs on `main`
- **FR:publish.npm** (P1): Release workflow MUST publish the package to npm with provenance
  > - @req FR:devops-platform/publish.provenance
  - **FR:publish.npm.credential** (P1): Release workflow MUST read the npm credential from a repository secret
    > - @req FR:devops-platform/publish.credential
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
  > - @req FR:prep.changelog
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
