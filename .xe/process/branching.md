# Branching Strategy for Genesis

- **[`main`](https://github.com/Xerilium/genesis/tree/main)** is released: it always reflects the latest published release. Don't work in this branch; release promotions only.
- **[`dev`](https://github.com/Xerilium/genesis/tree/dev)** is the default branch and the next release in progress. Feature PRs land here.
- **Feature branches** for in-progress work:
  - **`features/{name}`** for shared multi-author work
  - **`xe/{rollout-id}`** for Catalyst-driven work
  - **`{username}/{name}`** for solo human work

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

Workflow: branch from `dev` → PR back to `dev` → squash-merge → branch auto-deleted (repo setting). `main` only moves on release.

## Rules

- **PRs only; never push to `main` or `dev` directly.** If something lands on either by mistake, escalate before any reset, force-push, or direct revert; reverts go through a PR.
- Feature PRs target `dev`. Release PRs and `hotfix/*` PRs target `main`.
- PR titles use [Conventional Commits](https://www.conventionalcommits.org/): `type(feature-id): description`
  > `{type}` = `feat`, `fix`, `chore`, `docs`, `refactor`
  >
  > `{feature-id}` = the feature being changed; multi-feature PRs use the primary feature.
  >
  > **Exception:** `dev` → `main` release PRs use `Release: <what shipped>` (no type) so releases read as chapter headings in `main`'s log.
- **A commit subject is a changelog entry, not an implementation note.** A commit message's first line and a PR title are held to the same bar, because squash-merge makes them the same string and the release merge carries it onto `main` unchanged. The bar: someone who did not work on the change reads the title and nothing else, and can say what is different now and why anyone would care. Name the change, not the mechanism; no requirement IDs, file paths, PR numbers, or symbol names; claim exactly what the diff delivers. Keep the description within 64 characters.
- **Squash-and-merge into `dev`** (one PR = one commit).
- **Merge-commit `dev` → `main`** for releases. This preserves `dev`'s commit SHAs on `main` so the next release PR diffs cleanly. Never use Squash or Rebase for `dev` → `main`; both rewrite SHAs and break the merge-base for later releases.
- Rebase solo branches (`xe/*`, `{username}/*`) to stay current with `dev`. On shared `features/*` branches, merge `dev` in instead; rebasing forces force-pushes that hurt collaborators.
- Merges, releases, and publishing stay with the maintainer.

Merge commits:

- "Allow merge commits" stays off, so PRs into `dev` can only squash.
- For a `dev` → `main` release, turn it on, merge, and turn it off.

## Stacked branches

When a branch is built on another feature branch (not `dev`), never squash the parent to simplify a rebase. The anchor-tag and `--onto` pattern makes a one-commit parent and a thirty-commit parent cost the same.

**Anchor tag = the child's memory of its base.** When you create a branch on top of a parent, tag the parent's tip so a later rebase knows which commits belong to the child:

```bash
git tag -f stack-base/<child-branch>   # run from the parent tip, at branch-creation time
```

**Rebasing a stacked child.** Never run a plain `git rebase dev <child>` on a stacked branch; it replays the parent's commits into the child and causes mass conflicts. Rebase the parent first, then move the child with `--onto`:

```bash
# 1. rebase the parent, then re-anchor to its new tip
git switch <parent-branch> && git rebase origin/dev
git tag -f stack-base/<parent-branch>

# 2. move the child onto the parent's new tip (replays ONLY the child's commits)
git switch <child-branch>
git rebase --onto <parent-branch> stack-base/<parent-branch> <child-branch>
git tag -f stack-base/<child-branch>   # re-anchor if anything is stacked on THIS child
```

After the parent's PR squash-merges into `dev`, rebase the child onto `dev` with the parent's pre-merge tag: `git rebase --onto dev stack-base/<parent-branch> <child-branch>`.

Enable `git rerere` once per clone (`git config rerere.enabled true && git config rerere.autoupdate true`) so each conflict is resolved once and replayed on every later rebase in the stack.

## Releases

Releases ship when `dev` holds a useful set of changes and the Pages preview of `dev` looks right. The maintainer runs the release workflow (manual dispatch), which builds, publishes the packages, attaches the hosted CSS to the GitHub release, and commits `docs/css` to `main`. The milestone plan is in the blueprint.

## Versioning

One version per published package, taken from the release tag `v{MAJOR}.{MINOR}.{PATCH}`. Never commit a version bump outside the release workflow.

| Event                           | Bump                                                  | Tagged?              |
| ------------------------------- | ----------------------------------------------------- | -------------------- |
| Commit lands on `dev`           | none                                                  | no                   |
| Merge to `main` (release)       | minor                                                 | yes, `vX.Y.0`        |
| Merge to `main` (hotfix)        | patch                                                 | yes, `vX.Y.Z`        |
| Breaking change (after 1.0)     | major                                                 | yes, `vX.0.0`        |

Published CSS versions are immutable. See the `react` and `devops-release` features for the stable contract.

**Rollback:** revert PR against `main`, then merge `main` → `dev` to reconcile.

**Recovery from an accidental squash or rebase merge into `main`:** escalate first, because this is a direct push to `main`. `main`'s merge-base regresses against `dev` and the next release PR shows unrelated files. Re-establish the baseline by merging `dev` into `main` with the `ours` strategy, which records the history link without touching `main`'s tree. If `dev` has moved on since the bad merge, pin to the exact `dev` SHA that was squashed.

```bash
git checkout main && git pull
git merge origin/dev -s ours -m "chore: Reconcile main after accidental squash/rebase merge"
git push origin main
```

### Hotfix

User-impacting bugs in a released version only.

1. Branch from `main` as `hotfix/{description}`.
2. PR titled `Hotfix: <what's fixed>` targeting `main`; merge with a merge commit.
3. Merge `main` → `dev` to bring the fix forward and reconcile history. Without this, the next release PR conflicts.

## Environments

- `main` → released site and hosted CSS on GitHub Pages.
- `dev` and PR branches → preview builds follow the `docs-site` feature.
