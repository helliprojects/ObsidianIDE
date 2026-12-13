# Architecture

The plugin entry point is a composition root. The existing editor, Run and Shell behavior, view/command IDs, data.json schema, PTY bridge protocol and packaging paths remain compatible with the 0.1.5 preview.

- core: settings persistence and Obsidian lifecycle/command registration; the instance-scoped event bus forwards layout changes to the terminal manager.
- editor: CodeView manages the file lifecycle and saving; EditorFactory builds CodeMirror states; LanguageRegistry maps Python, JavaScript, HTML, CSS, YAML and JSON extensions (including `.htm` and `.yml` aliases) to their CodeMirror language support. Run remains restricted to Python and JavaScript.
- terminal: TerminalManager owns the lazy panel, TerminalPanel owns the tabs and layout, TerminalSession owns one xterm and bridge child process, TerminalProtocol defines and validates the UI-side messages.
- execution: ExecutionManager routes explicit Run actions; PythonRunner and JavaScriptRunner build argument arrays; ExecutionManager rejects non-executable extensions; RuntimeResolver locates the packaged Node and bridge.
- security: WorkspaceTrust is the current local-desktop boundary only, not a sandbox, trust prompt or persisted trust model. A full trust model and process isolation remain separate work.
- settings: the settings tab delegates executable changes to SettingsManager.
- UI styling remains in src/panel.css because the existing build consumes that path. No new UI framework or empty directory is introduced.
- bridge: unchanged external Node.js/native PTY backend. The plugin and bridge continue to communicate using newline-delimited JSON.

The 0.1.6 preview includes this refactor and the New code and individual terminal close controls. Native PTY tests, real Obsidian E2E, and platform packaging remain the regression gates. Known process-tree cleanup, sandboxing and backpressure limitations remain open.
