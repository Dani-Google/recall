## Summary

<!-- What does this change, and why? Link the related issue if there is one. -->

## Checklist

- [ ] Tests pass: `npm test`, plus `npx tsc --noEmit && npm run build` (viewer) or `cargo test` (desktop) if touched
- [ ] New logic has a test
- [ ] No new runtime dependencies in `plugin/` (or the dependency was discussed in an issue first)
- [ ] Nothing new leaves the machine (memory, prompts, paths), or this was agreed in an issue
- [ ] Screenshots attached for viewer changes (demo data only)
- [ ] Commits are signed off (`git commit -s`)
