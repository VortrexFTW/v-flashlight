# v-flashlight

Flashlight beams for peds (toggled with exports).

## Context Rules (read this first)
- Start with `INDEX.md` to find exact file and line ranges. Do not read whole large files unless needed.
- Engine is SpiderMonkey 60: no `?.`, `??`, class fields, `globalThis`, or ES module `import`/`export`.
- Indent with tabs. Keep opening braces `{` inline.
- Put configurable values (timings, sizes, colors, positions, limits, keys, toggles) in globals at the top of each script.

## Layout
- `meta.xml`: scripts: `server.js` (server), `client.js` (client)
- `INDEX.md`: compact file list and symbol/line-range map.

## Adding or Modifying Features
1. Check `INDEX.md` (and `symbols/*.md` if present) to locate the relevant function, event, net handler, or export.
2. Read only that line range plus any top-of-file config globals you need.
3. Add new tuning constants to the config globals at the top of the script.
4. If adding a new script file, register it in `meta.xml` with the right `type` (`server`/`client`).
5. Keep changes compatible with SpiderMonkey 60 and verify with `node --check <file>`.
- `INDEX.md` auto-refresh on git commit via `.githooks/pre-commit` and `tools/update-ai-index.py`.
