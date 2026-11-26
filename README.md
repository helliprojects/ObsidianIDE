# Obsidian IDE

**Development prototype / 0.1.0** — a desktop Obsidian plugin for programming education. The goal is a VS Code-like workflow inside an ordinary vault: open a code file, edit it, click Run, and interact with the program in a persistent bottom terminal.

## Architecture

- Obsidian `TextFileView` for `.py` and `.js` files; CodeMirror 6 provides line numbers, syntax highlighting and editing.
- A bottom panel attached to the main workspace root, not to an individual file. Hide/show does not terminate sessions. The panel uses a CSS layout integration that needs testing against Obsidian versions and themes.
- xterm.js + FitAddon display real PTY sessions. An external Node.js process loads `node-pty`, avoiding a direct dependency on Electron's native ABI. Each shell or run session has its own bridge.
- Run saves the active file and starts Python (unbuffered) or Node.js in its directory, with separate command arguments instead of constructing a shell command. A running Run session must be stopped or finished before launching another.

## Developer setup (not a ready-to-install release)

1. Install desktop Obsidian (1.8+), Node.js 22 with npm, and Python 3. Native `node-pty` installation may require build tools (C++/Python/node-gyp). On Windows use a current Windows 10/11 system and PowerShell.
2. Copy this entire project into a **test vault**, under `.obsidian/plugins/obsidian-ide/` (or its configured plugin directory). Run the following from that directory:

   ```sh
   npm install
   npm test
   npm run build
   ```

3. Enable community plugins in the test vault and enable **Obsidian IDE**. Disable other plugins claiming `.py` or `.js` extensions, and enable detection of all file extensions in Obsidian's Files and links settings if required.
4. Copy `examples/hello.py` and `examples/hello.js` outside the hidden plugin folder into a visible vault folder. Open `hello.py`, edit, and click **Run**. Type a name into the terminal.
5. `Ctrl+J` (`Cmd+J` on macOS) toggles the panel; `Ctrl+Enter` / `Cmd+Enter` runs a code file from its editor. The command palette also provides terminal and run actions. Use `+ Shell` for a regular shell, `Stop` to terminate the selected PTY, and the resize grip to change panel height.
6. If the GUI process cannot find Python, Node or your shell, specify absolute executable paths in the plugin settings. The bridge and its dependencies must remain present in the plugin folder.

## First milestone acceptance criteria (manual, not yet verified)

- The panel stays at the bottom when switching between Markdown and code files or rearranging normal editor tabs; resizing does not obscure text.
- Unsaved changes are saved before Run; `input()` accepts interactive input; output, errors and exit codes are visible. Check paths with spaces and Persian characters.
- `Ctrl+C`, Stop, shell tabs, hide/show and plugin unload behave correctly; confirm child processes do not survive unload, including on Windows.
- Test on Windows first as a provisional priority, then macOS/Linux. Test dark/light themes and layout changes. Pop-out windows and mobile are out of scope for this prototype.

## Verification status

Four dependency-free protocol tests passed, and the JavaScript bridge/build files passed syntax checks. Dependencies could not be installed in the preparation environment (npm DNS unavailable). No full TypeScript type check, bundle build, native PTY integration or Obsidian UI test has been completed. Package versions, platform compatibility, and the main workspace layout require validation. No release binaries or lockfile are included.

## Security

This is a real local terminal, **not a sandbox**. Commands can access whatever the OS user can access. Use a restricted student account or a dedicated isolated machine/VM, and trusted vaults only. Do not enable automatic execution of code from notes or downloaded files. Process-tree cleanup, distribution of native dependencies and terminal hardening are release blockers.

## Next steps

1. Validate the panel layout, runtime dependencies and actual interactive PTY on a Windows test vault; add CI builds and a lockfile.
2. Package a native bridge for easy installation; implement reliable process-tree termination, tab close/restart, persistence of panel preferences and accessibility.
3. Evaluate Monaco versus CodeMirror for VS Code-like language services, completions and diagnostics.
4. Add interpreter discovery, virtual environments, configurable run tasks, and classroom isolation.

License: not selected yet. This prototype is intended for the owner's review before public distribution.
