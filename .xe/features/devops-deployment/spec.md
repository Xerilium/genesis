---
id: devops-deployment
title: DevOps Deployment
description: GitHub Pages deploy of the docs site on main merge, with post-deploy verification
dependencies: [devops-build, devops-platform, devops-runner]
---

<!-- markdownlint-disable single-title -->

# Feature: DevOps Deployment

## Purpose

Publish the docs site and its hosted CSS from `main` the same way every time, and confirm they respond before the deploy counts as done.

## Scenarios

### FR:pages: Deploy the docs site

Product Engineer needs the docs site deployed on every merge to `main` so that readers always see the current docs.

- **FR:pages.@gh-action** (P1): Interface: `.github/workflows/pages.yml`
- **FR:pages.triggers** (P1): Pages workflow MUST run on each push to `main` that changes `docs/` or the workflow file
  - **FR:pages.triggers.manual** (P2): Pages workflow MUST also run on manual dispatch
- **FR:pages.runner** (P1): Pages workflow MUST run on the shared self-hosted runner pool
  > - @req FR:devops-runner/pool.labels
- **FR:pages.gate** (P1): Pages workflow MUST deploy only a commit whose CI check passed
  > - @req FR:devops-build/ci.check
- **FR:pages.build** (P1): Pages workflow MUST run `pnpm docs:build` before it uploads the site
  - **FR:pages.build.css** (P1): `pnpm docs:build` MUST build the hosted CSS for a version only when its `css/<MAJOR.MINOR>` folder is missing
    > - @req FR:docs-site/css.versions.immutable
  - **FR:pages.build.fail** (P1): Pages workflow MUST stop and deploy nothing when the build fails
- **FR:pages.artifact** (P1): Pages workflow MUST upload the `docs/` folder as the site artifact
- **FR:pages.deploy** (P1): Pages workflow MUST deploy the artifact with `actions/deploy-pages` to the `github-pages` environment
  > - @req FR:devops-platform/pages.deploy
- **FR:pages.permissions** (P1): Pages workflow MUST request only `contents: read`, `pages: write`, and `id-token: write`
- **FR:pages.pin** (P1): Pages workflow MUST pin every third-party action to a full commit SHA
  > - @req FR:devops-build/ci.pin
- **FR:pages.previews** (P3): Pages workflow MUST NOT deploy previews for pull requests
- **FR:pages.output** (P2): Run summary (string) — the deployed site URL

### FR:concurrency: Serialize deploys

Product Engineer needs one deploy at a time so that an older commit never replaces a newer one.

- **FR:concurrency.group** (P1): Pages workflow MUST join one concurrency group named `pages`
- **FR:concurrency.latest** (P1): Pages workflow MUST cancel a queued or running deploy when a newer commit starts one
- **FR:concurrency.order** (P2): Pages workflow MUST end with the newest `main` commit live

### FR:verify: Verify the deploy

Product Engineer needs the deployed site checked so that a broken deploy shows up as a failed run.

- **FR:verify.input** (P2):
  - Site URL (string) — from the deploy step output
  - Hosted CSS path (string) — `css/latest/genesis.css` under the site URL
- **FR:verify.site** (P1): Pages workflow MUST fail the run unless the site URL answers HTTP 200
- **FR:verify.css** (P1): Pages workflow MUST fail the run unless the hosted CSS URL answers HTTP 200 with a CSS content type
- **FR:verify.retry** (P2): Pages workflow MUST retry each check for up to 2 minutes before it fails
- **FR:verify.output** (P2): Run summary (string) — names each URL that failed
- **FR:verify.rollback** (P2): Maintainer MUST roll back by re-running the workflow on the last good commit

## Data Model

None

## Architecture Constraints

- The site is static; no server runs on deploy
- Deploys use the repository's `github-pages` environment and no external host

## External Dependencies

- GitHub Pages, `actions/configure-pages`, `actions/upload-pages-artifact`, `actions/deploy-pages`, `curl`
