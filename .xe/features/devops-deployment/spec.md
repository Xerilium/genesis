---
id: devops-deployment
title: DevOps Deployment
description: GitHub Pages deploy of the docs site on main merge, with post-deploy verification
dependencies: [devops-build, devops-runner, docs-site]
---

<!-- markdownlint-disable single-title -->

# Feature: DevOps Deployment

## Purpose

Publish the docs site and its hosted CSS from `main` the same way every time, and confirm they respond before the deploy counts as done.

## Scenarios

### FR:pages: Deploy the docs site

Product Engineer needs the docs site deployed on every merge to `main` so that readers always see the current docs.

- **FR:pages.@gh-action** (P1): Interface: `.github/workflows/pages.yml`
- **FR:pages.input** (P2):
  - Site URL (string) — from the deploy step output
  - Hosted CSS path (string) — `css/latest/genesis.css` under the site URL
- **FR:pages.env** (P1): Repository MUST use the `github-pages` environment, with Pages source set to GitHub Actions
  - **FR:pages.env.branches** (P2): Repository MUST allow deployment to the `github-pages` environment from `main` only
- **FR:pages.triggers** (P1): Pages workflow MUST run on each push to `main` that changes `docs/` or the workflow file
  - **FR:pages.triggers.manual** (P2): Pages workflow MUST also run on manual dispatch
  - **FR:pages.triggers.previews** (P3): Pages workflow MUST NOT deploy previews for pull requests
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
- **FR:pages.permissions** (P1): Pages workflow MUST request only `contents: read`, `pages: write`, and `id-token: write`
- **FR:pages.pin** (P1): Pages workflow MUST pin every third-party action to a full commit SHA
  > - @req FR:devops-build/ci.pin
- **FR:pages.concurrency** (P1): Pages workflow MUST join one concurrency group named `pages`
  - **FR:pages.concurrency.latest** (P1): Pages workflow MUST cancel a queued or running deploy when a newer commit starts one
  - **FR:pages.concurrency.order** (P2): Pages workflow MUST end with the newest `main` commit live
- **FR:pages.verify** (P1): Pages workflow MUST verify the deployed site before the run ends
  - **FR:pages.verify.site** (P1): Pages workflow MUST fail the run unless the site URL answers HTTP 200
  - **FR:pages.verify.css** (P1): Pages workflow MUST fail the run unless the hosted CSS URL answers HTTP 200 with a CSS content type
  - **FR:pages.verify.retry** (P2): Pages workflow MUST retry each check for up to 2 minutes before it fails
- **FR:pages.output** (P2): Run summary (string) — the deployed site URL and each URL that failed verification

## Data Model

None

## Architecture Constraints

- The site is static; no server runs on deploy
- Deploys use the repository's `github-pages` environment and no external host

## External Dependencies

- **GitHub Pages** — hosts the static site
- **`actions/configure-pages`** — prepares the Pages deploy
- **`actions/upload-pages-artifact`** — packages the site artifact
- **`actions/deploy-pages`** — publishes the artifact
- **`curl`** — checks the deployed URLs
