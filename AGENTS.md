# Agent instructions (DesignApp.Web)

For any coding agent (Codex, Cursor, Copilot, Claude Code...). Read these first and follow them exactly:

1. **`CLAUDE.md`** (this folder): the commands and the code conventions of the React frontend.
2. **`DESIGN.md`** (this folder): the style guide. Read it before any UI work, and keep every page and dialog to it.
   It covers the tokens, fonts, layout, cards, dialogs, states, dark mode, and how to check a UI change.
3. **`../DesignApp.Api/CLAUDE.md`** and **`../DesignApp.Api/AGENTS.md`**: the shared house rules for both repos. They
   cover commits, Word files, secrets, paid AI, and how the user wants changes tested (their Visual Studio F5 run at
   http://localhost:5173, screenshots, a bug hunt, then `npm run e2e`). Its **Keeping the code clean** section (data
   over code, small units, no magic strings, one job per file, unit tests for pure logic) applies here too.

The API is the sibling repo `../DesignApp.Api`; the two are always changed and tested together.
