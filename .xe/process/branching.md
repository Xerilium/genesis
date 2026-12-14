# Branching Strategy for Genesis

- **[`main`](https://github.com/Xerilium/genesis/tree/main)** holds the latest published release. Only releases and hotfixes change it.
- **[`dev`](https://github.com/Xerilium/genesis/tree/dev)** is the default branch and the next release in progress. Feature PRs land here.
- **Working branches** hold in-progress work:
  - **`features/{name}`**: shared work by several authors
  - **`xe/{rollout-id}`**: Catalyst-driven work
  - **`{username}/{name}`**: solo human work
  - **`xe/release-{version}`**: release prep, opened by the release prep workflow
  - **`hotfix/{description}`**: fixes to a released version

```mermaid
gitGraph
  commit tag: "v0.1.0"
  branch dev
  checkout dev
  commit
  branch features/board
  commit
  commit
  checkout dev
  merge features/board
  checkout main
  merge dev tag: "v0.2.0"
```

Workflow: branch from `dev`, open a PR to `dev`, squash-merge, and the branch is deleted on merge. `main` moves only on release.

## Rules

- **Change `main` and `dev` through PRs only.** If a direct push lands on either, escalate before any reset, force-push, or direct revert. Revert through a PR.
- Feature PRs target `dev`. Release PRs and `hotfix/*` PRs target `main`.
- PR titles use [Conventional Commits](https://www.conventionalcommits.org/): `type(scope): description`
  > `{type}` = `feat`, `fix`, `chore`, `docs`, or `refactor`
  >
  > `{scope}` = the feature id the PR changes; a PR that changes several features uses the primary one.
  >
  > **Exceptions:** `dev` → `main` release PRs use `Release: <what shipped>`. Hotfix PRs use `Hotfix: <what is fixed>`.
- **A commit subject is a changelog entry.** Squash-merge makes the PR title the commit subject, and the release merge carries it onto `main`. A reader who did not work on the change must learn from the title alone what changed and why it matters.
  - Name the change, not the mechanism.
  - Leave out requirement IDs, file paths, PR numbers, and symbol names.
  - Claim only what the diff delivers.
  - Keep the description to 64 characters or fewer.
- **Squash-merge PRs into `dev`.** One PR is one commit.
- **Merge-commit `dev` → `main` releases.** This keeps `dev`'s commit SHAs on `main`, so the next release PR shows only new changes. Never squash or rebase a release PR; both rewrite SHAs and break the merge base.
- Rebase solo branches (`xe/*` and `{username}/*`) to stay current with `dev`, and push with `--force-with-lease`. Merge `dev` into shared `features/*` branches; a rebase forces collaborators to reset.
- The maintainer merges PRs, runs releases, and publishes. A PR labeled Autopilot merges itself only after every merge gate passes. Automation never merges a release or hotfix PR.

Repository settings:

- Squash is the only merge method for PRs into `dev`; the "Allow merge commits" setting is off.
- For a `dev` → `main` release or a hotfix, turn merge commits on, merge, and turn them off.
- Merged branches are deleted automatically.

## Stacked branches

A stacked branch builds on another feature branch, not on `dev`. Never squash the parent branch's commits to ease a rebase; the anchor tag and `--onto` rebase cost the same for one commit or thirty.

**Anchor tag:** a local tag at the parent's tip that marks where the child starts. Create it when you create the child, so a later rebase replays only the child's commits:

```bash
git tag -f stack-base/<child-branch>   # run from the parent tip, when you create the child
```

**Rebase a stacked child.** Never run a plain `git rebase dev <child>` on a stacked branch. It replays the parent's commits into the child and causes conflicts on every one. Rebase the parent first, then move the child with `--onto`:

```bash
# 1. rebase the parent, then re-anchor to its new tip
git switch <parent-branch> && git rebase origin/dev
git tag -f stack-base/<parent-branch>

# 2. move the child onto the parent's new tip (replays only the child's commits)
git switch <child-branch>
git rebase --onto <parent-branch> stack-base/<parent-branch> <child-branch>
git tag -f stack-base/<child-branch>   # re-anchor if another branch stacks on this child
```

After the parent's PR squash-merges into `dev`, rebase the child onto `dev` with the parent's tag: `git rebase --onto dev stack-base/<parent-branch> <child-branch>`.

Enable `git rerere` once per clone, so Git replays each conflict resolution on every later rebase in the stack: `git config rerere.enabled true && git config rerere.autoupdate true`.

## Releases

A release ships when `dev` holds a useful set of changes. The maintainer runs each step by hand:

1. Run the release prep workflow. It removes the `-dev` identifier from the package version, applies the version bump the changes require, adds the changelog entry, and opens a PR on `xe/release-{version}`. Squash-merge that PR into `dev`.
2. Open a `dev` → `main` PR titled `Release: <what shipped>` and merge-commit it.
3. Close or resolve every open issue and PR labeled `Release: Blocker`. The release workflow fails while any remain.
4. Run the release workflow on `main` by manual dispatch. It runs the quality gates and a dependency audit, publishes the package to npm with provenance, creates the `v{version}` tag and GitHub release with the hosted CSS attached, commits `docs/css` to `main`, and starts the Pages deploy.

The milestone plan is in the blueprint. See the `devops-release` feature for the full contract.

## Versioning

One version per published package, taken from the package `package.json`. The release tag is `v{MAJOR}.{MINOR}.{PATCH}`. Only the release prep workflow and hotfix PRs change a version.

| Event                       | Bump                | Tagged?                            |
| --------------------------- | ------------------- | ---------------------------------- |
| Commit lands on `dev`       | none                | no                                 |
| Release (`dev` → `main`)    | set by release prep | yes, `vX.Y.Z`, by release workflow |
| Hotfix                      | patch               | yes, `vX.Y.Z`, by release workflow |
| Breaking change (after 1.0) | major               | yes, `vX.0.0`, by release workflow |

Published CSS versions never change. See the `react` and `devops-release` features for the stable contract.

**Rollback:** revert through a PR against `main`, then merge `main` into `dev`.

**Recovery from a squash or rebase merge into `main`:** escalate first, because fixing it needs a direct push to `main`. The merge base of `main` and `dev` regresses, and the next release PR shows unrelated files. Restore it by merging `dev` into `main` with the `ours` strategy, which links the histories and leaves `main`'s files unchanged. If `dev` has moved on since the bad merge, merge the exact `dev` SHA that was squashed.

```bash
git checkout main && git pull
git merge <dev-sha> -s ours -m "chore: Reconcile main after squash or rebase merge"
git push origin main
```

### Hotfix

Use a hotfix for a user-impacting bug in a released version.

1. Branch from `main` as `hotfix/{description}`.
2. In the same branch, set the patch version and add the changelog entry. The release workflow requires both.
3. Open a PR titled `Hotfix: <what is fixed>` against `main` and merge-commit it.
4. Run the release workflow on `main`.
5. Merge `main` into `dev`. Without this, the next release PR conflicts.

## Environments

- `main` deploys the released docs site and hosted CSS to GitHub Pages.
- `dev` and PR branches have no preview deploys. See the `devops-deployment` feature.
