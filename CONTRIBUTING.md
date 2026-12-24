# Contributing

Thanks for helping make Tomo UI (`@tomo-design/*`) better.

- **Bugs:** open an issue with the component name, what you expected, what happened, and your browser or host environment. A short screenshot or recording helps.
- **Ideas:** open an issue describing the screen you are building and the component, block, or template you are missing.
- **Pull requests:** keep changes small and focused on one component, block, template, or token fix. Match the existing conventions:
  - Use semantic tokens from `@tomo-design/tokens` (no hard-coded theme colors or business-specific copy/APIs).
  - Support Light and Dark modes, keyboard navigation, visible focus, and `prefers-reduced-motion`.
  - Keep components free of private dependencies, secrets, external scripts, or third-party proprietary assets.
  - Run `./tomo-ui check` (or `./tomo-ui pack`) for offline submissions, and run `pnpm typecheck && pnpm test` before opening a PR.

By contributing, you agree that your contribution is licensed under the MIT License.
