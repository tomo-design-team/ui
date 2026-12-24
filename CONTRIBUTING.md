# Contributing to Tomo UI

If a change helped in your app, show how another project could use it. For a bug or an idea, [open an issue](https://github.com/tomo-design-team/ui/issues/new) with the closest component, a minimal example, your environment and the behavior you expected.

**Working with an agent?** Read [Contribute](packages/mcp/skills/tomo-ui/SKILL.md#contribute) or call `get_skill({"topic":"contribute"})`. Prepare a local patch and a [PR draft](.github/PULL_REQUEST_TEMPLATE.md). Only push, upload or open a PR when the user has authorized that action and destination.

## 1. Find the closest match

Search [components](https://tomo.kenvoai.com/components), [blocks](https://tomo.kenvoai.com/blocks) and [templates](https://tomo.kenvoai.com/templates) or use MCP `search_components`. Keep the slug when improving an existing item. For a new item, pick a unique kebab-case slug and explain what the closest match lacks.

Keep each PR focused on one change. For example, if an approval dialog loses keyboard focus after an error, reproduce that behavior with a simulated failure and test the retry. Keep the app’s permissions and network calls in the host.

## 2. Prepare the source

Work on a branch based on `tomo-design-team/ui` → `main`. External contributors can use a fork. Use props and callbacks for app-specific data and actions, semantic tokens from `@tomo-design/tokens` for styling, and synthetic data in examples.

| Change | Source | Catalog | Demo |
| --- | --- | --- | --- |
| Component | [UI primitives](packages/ui/src/primitives) | [UI catalog](packages/ui/src/catalog.ts) | [Components](apps/web/src/demos/component-demos.tsx) |
| Block | [Blocks](packages/blocks/src) | [Block catalog](packages/blocks/src/catalog.ts) | [Blocks and templates](apps/web/src/demos/catalog-demos.tsx) |
| Template | [Templates](packages/templates/src) | [Template catalog](packages/templates/src/catalog.ts) | [Blocks and templates](apps/web/src/demos/catalog-demos.tsx) |

Update the owning package’s `src/index.ts` exports and catalog as needed. Include a focused test and a runnable example for new behavior. Regenerate the registry from source. Keep generated files out of the PR.

## 3. Verify the change

From the repository root, use the [development prerequisites](README.md#本地构建与验证). On a fresh checkout run `pnpm install --frozen-lockfile` first.

```sh
pnpm build:packages && pnpm build:registry
pnpm typecheck && pnpm test
```

Use `pnpm dev` to check the example at narrow and desktop widths in light and dark modes. Check keyboard navigation, visible focus, reduced motion and relevant states such as loading, failure and retry. Record failures and skipped checks.

### Optional offline review

For a standalone file, run the [CLI](https://tomo.kenvoai.com/docs/cli) beside your sanitized TSX. Replace the filename, kind and slug as needed.

```sh
./tomo-ui check component MyButton.tsx --name my-button
./tomo-ui pack component MyButton.tsx --name my-button
```

`check` performs a static preflight. `pack` creates a local ZIP containing only the original file and a manifest with its SHA-256. Neither command uploads files. For multi-file changes, submit the source, dependencies, examples and tests together in the PR.

## 4. Submit for review

Review the diff, commit metadata, logs and screenshots. Remove secrets, internal URLs, identifying project data, private dependencies, external scripts and restricted assets. A short anonymized use case is enough. Credit a source project only when it is public and you have permission.

Target [tomo-design-team/ui](https://github.com/tomo-design-team/ui) on `main` and fill in the [PR template](.github/PULL_REQUEST_TEMPLATE.md). Include the slug, usage example, API and dependency changes, and verification results. A maintainer reviews the change before it enters the library.

The [contributions dashboard](https://tomo.kenvoai.com/contributions) groups PRs by creation date and shows their current status. Keep one kind and one kebab-case identifier on the two template lines so the dashboard can match your PR to the catalog.

```md
- **Kind** component
- **Slug or name** button
```

By submitting a PR, you confirm you have the right to share your contribution under the [MIT License](LICENSE).
