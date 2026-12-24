## Summary

<!-- Keep one Kind. Enter a single kebab-case identifier after Slug or name.
     The contributions dashboard uses both fields to match this PR to the catalog. -->
- **Kind**  `component` | `block` | `template` | `tokens` | `docs`
- **Slug or name**
- **Use case** (anonymized, public credit optional)
- **Closest catalog item** and why this change is needed
- **What changed**
- **API, dependency and compatibility changes**
- **Minimal usage example**

## Checklist

- [ ] One focused change
- [ ] Checked existing catalog entries to avoid duplicates
- [ ] Uses `@tomo-design/tokens` semantic variables (no hard-coded theme colors or business-specific copy/APIs)
- [ ] Supports Light & Dark modes, keyboard navigation, visible focus, and `prefers-reduced-motion`
- [ ] No private dependencies, secrets, internal URLs, external scripts, or third-party proprietary assets
- [ ] Updated the single-source catalog (if adding/changing an item)

## Verification

<!-- Record actual results. Explain any failed or unrun checks. -->

- `pnpm build:packages && pnpm build:registry`
- `pnpm typecheck && pnpm test`
- Tests or reproduction steps and sanitized screenshots or notes (light, dark, narrow width)
- Optional single-file CLI preflight and local imports

## License

By submitting this pull request, I confirm that this contribution is licensed under the MIT License.
