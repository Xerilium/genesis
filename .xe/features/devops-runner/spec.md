---
id: devops-runner
title: DevOps Runner
description: Rules for running Genesis CI on the organization's shared self-hosted runner pool
dependencies: [devops-init]
---

<!-- markdownlint-disable single-title -->

# Feature: DevOps Runner

## Purpose

Run Genesis CI on the organization's own compute, so hosted-minute limits never block a build. Another owner runs the pool; this feature sets how Genesis uses it safely.

## Scenarios

### FR:pool: Consume the shared pool

Product Engineer needs every Genesis job to route to the shared self-hosted pool so that builds run on owned compute.

- **FR:pool.labels** (P1): Workflow MUST set `runs-on: [self-hosted, linux, x64, xe]` on each job that uses the pool
- **FR:pool.owner** (P1): Organization platform team MUST own pool provisioning, scaling, and credentials
  - **FR:pool.owner.boundary** (P1): Genesis MUST NOT define or deploy runner infrastructure
- **FR:pool.prereqs** (P2): Job MUST install its own toolchain through setup actions, with no state kept between jobs
  > - @req FR:devops-init/init.node
  > - @req FR:devops-init/init.pnpm
- **FR:pool.ephemeral** (P2): Job MUST assume the runner is ephemeral and holds no cache or file from an earlier job
- **FR:pool.hosted** (P2): Job MAY pin a GitHub-hosted runner only when it handles untrusted event context

### FR:trust: Keep untrusted code off the pool

Product Engineer needs fork code kept off the pool so that outside contributors cannot run code on owned compute.

- **FR:trust.no-fork-code** (P1): Workflow MUST gate each pool job on `github.event.pull_request.head.repo.full_name == github.repository`
  - **FR:trust.no-fork-code.base-context** (P1): Workflow MUST pin every job reachable on `pull_request_target` or `workflow_run` to a GitHub-hosted runner
- **FR:trust.secrets** (P1): Workflow MUST NOT expose a repository secret to a job that runs fork code
- **FR:trust.permissions** (P2): Workflow MUST declare the least `permissions` each job needs

### Non-functional Requirements

- **NFR:pool.no-secrets-in-repo** (P1): Repository MUST NOT hold runner credentials or other long-lived secret material

## Data Model

None

## Architecture Constraints

- Pool labels are the only coupling between Genesis and the pool; Genesis MUST NOT depend on pool internals.

## External Dependencies

- **Organization self-hosted runner pool** — GitHub Actions runners with the `self-hosted`, `linux`, `x64`, and `xe` labels, owned outside this repo
