@AGENTS.md

## Claude Code

The rules above are the whole guide. This part only says how the project plugs into Claude Code.

- `.claude/settings.json` runs `tools/hook.js` after each edit and at the end of each turn. It tells you when a file does
  not parse or the quick tests fail. It grants no permissions: those belong to each person's own settings.
- `.claude/skills/` holds short entry points for common tasks. The knowledge is in `docs/`, where every agent can read
  it. Change it there, not in the skill.
- `.claude/launch.json` starts the game on port 8123 for the preview in the desktop app.
