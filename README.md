# Obsidian IDE

**Development prototype / 0.1.7** — a desktop Obsidian plugin for programming education. The goal is a VS Code-like workflow inside an ordinary vault: open a code file, edit it, click Run, and interact with the program in a persistent bottom terminal.

## Architecture

See [architecture and module responsibilities](docs/architecture.md) for the source layout.

- Obsidian `TextFileView` for `.py`, `.js`, `.html`/`.htm`, `.css`, `.yaml`/`.yml` and `.json` files; CodeMirror 6 provides language-aware syntax highlighting and editing for all eight extensions.
- A bottom panel attached to the main workspace root, not to an individual file. Hide/show does not terminate sessions. The panel uses a CSS layout integration that needs testing against Obsidian versions and themes.
- xterm.js + FitAddon display real PTY sessions. An external Node.js process loads `node-pty`, avoiding a direct dependency on Electron's native ABI. Each shell or run session has its own bridge.
- Run saves the active file and starts Python (unbuffered) or Node.js in its directory, with separate command arguments instead of constructing a shell command. Run is available only for `.py` and `.js`; HTML, CSS, YAML and JSON are editable with syntax highlighting but are not executed by the IDE. A running Run session must be stopped or finished before launching another.

## Supported editor languages

Python (`.py`), JavaScript (`.js`), HTML (`.html`, `.htm`), CSS (`.css`), YAML (`.yaml`, `.yml`) and JSON (`.json`) have dedicated CodeMirror language support. Use **New code** to create any of these file types. Only Python and JavaScript currently have Run support.

## IDE appearance

Run is in the code view header next to More options (Ctrl+Enter still works). In Settings → Community plugins → Obsidian IDE, choose IDE theme: Dark+ (default), Light+, Dark Modern, Monokai, Solarized Dark or High Contrast Dark. The VS Code-inspired palettes apply immediately to all open code editors and terminal sessions, are saved per vault, and are independent of Obsidian's theme. This is CodeMirror, not Monaco; VS Code extension themes are not imported.

## Install the published preview

1. Open [Releases](https://github.com/helliprojects/obsidianvscode/releases) and download the latest published Windows x64 ZIP. Linux/macOS builds are paused. Verify its SHA-256 checksum and extract it.
2. Copy the extracted `obsidian-ide` folder to your test vault's `.obsidian/plugins/` directory, preserving the `runtime` and `bridge` subdirectories. Do not mix packages from different platforms. Restart Obsidian, enable community plugins, and enable Obsidian IDE.
3. Python 3 must be installed separately. The preview bundles Node.js 22 and the native PTY backend, so no npm install or standalone Node is required for normal preview use. If Python is not found, set its executable path in plugin settings. No automatic downloads or code execution occur at startup.
4. Copy the examples into the visible vault, open a code file, and press Run. Use Ctrl/Cmd+J to toggle the terminal and the × next to each terminal tab to end that session. Right-click a folder or file in Files and select **New code** to create a Python, JavaScript, HTML, CSS, YAML or JSON file.

The published preview is private to repository collaborators, experimental and unsigned as a package. Normal CI validates Windows x64 builds and GUI tests only, without storing ZIPs or screenshots. Linux/macOS source support is retained but its automated validation and packaging are paused. An explicit manual workflow dispatch can retain a temporary artifact for one day when preparing a release or diagnosing a failure. A successful build alone does not prove GUI compatibility.

## Developer setup

1. Install desktop Obsidian (1.8+), Node.js 22 with npm, and Python 3. Native `node-pty` installation may require build tools (C++/Python/node-gyp). On Windows use a current Windows 10/11 system and PowerShell.
2. Copy this entire project into a **test vault**, under `.obsidian/plugins/obsidian-ide/` (or its configured plugin directory). Run the following from that directory:

   ```sh
   npm install
   npm test
   npm run build
   ```

3. Enable community plugins in the test vault and enable **Obsidian IDE**. Disable other plugins claiming `.py`, `.js`, `.html`, `.htm`, `.css`, `.yaml`, `.yml` or `.json` extensions, and enable detection of all file extensions in Obsidian's Files and links settings if required.
4. Copy `examples/hello.py` and `examples/hello.js` outside the hidden plugin folder into a visible vault folder. Open `hello.py`, edit, and click **Run**. Type a name into the terminal.
5. `Ctrl+J` (`Cmd+J` on macOS) toggles the panel; `Ctrl+Enter` / `Cmd+Enter` runs a code file from its editor. The command palette also provides terminal and run actions. Use **New code** in the Files context menu (or command palette) to create a Python, JavaScript, HTML, CSS, YAML or JSON file. Use `+ Shell` for a regular shell, `Stop` to terminate the selected PTY, × on a tab to close that session, and the resize grip to change panel height.
6. If the GUI process cannot find Python, Node or your shell, specify absolute executable paths in the plugin settings. The bridge and its dependencies must remain present in the plugin folder.

## First milestone acceptance criteria (manual, not yet verified)

- The panel stays at the bottom when switching between Markdown and code files or rearranging normal editor tabs; resizing does not obscure text.
- Unsaved changes are saved before Run; `input()` accepts interactive input; output, errors and exit codes are visible. Check paths with spaces and Persian characters.
- `Ctrl+C`, Stop, shell tabs, hide/show and plugin unload behave correctly; confirm child processes do not survive unload, including on Windows.
- Test on Windows x64; macOS/Linux validation is deferred. Test dark/light themes and layout changes. Pop-out windows and mobile are out of scope for this prototype.

## Verification status

CI runs dependency-free protocol and Windows executable-resolution unit tests. The v0.1.1 follow-up build passed Linux and both macOS architectures; Windows failed its Python launch test. v0.1.2 resolves Windows executables before native PTY launch, bundles the ConPTY DLL beside the native module, and updates Actions to Node 24-based versions. Check the latest CI run for verification. npm DNS is unavailable there; CI is configured to install dependencies, type-check, build, run native PTY integration tests and package Windows x64 only. Consult Actions for actual results. Obsidian GUI checks run on Windows only; manual acceptance testing remains necessary. No root lockfile has yet been generated; the build records actual Node/node-pty versions.

## Security

This is a real local terminal, **not a sandbox**. Commands can access whatever the OS user can access. Use a restricted student account or a dedicated isolated machine/VM, and trusted vaults only. Do not enable automatic execution of code from notes or downloaded files. Process-tree cleanup, distribution of native dependencies and terminal hardening are release blockers.

## Next steps

1. Validate the panel layout, runtime dependencies and actual interactive PTY on a Windows test vault; review CI results and generate a checked-in lockfile.
2. Validate packaged native bridge, process-tree termination, tab restart, persisted panel preferences and accessibility.
3. Evaluate Monaco versus CodeMirror for VS Code-like language services, completions and diagnostics.
4. Add interpreter discovery, virtual environments, configurable run tasks, and classroom isolation.

License: not selected yet. This prototype is intended for the owner's review before public distribution.

### Stability status
0.1.7 is a preview, not a verified classroom release. Build artifacts alone are not proof of GUI functionality. Require the Windows E2E job, including real screenshot pixel checks, before recommending installation. Test in a disposable vault first. If activation disrupts Obsidian, close the app and move the plugin folder out of the vault; do not remove the entire .obsidian folder.
