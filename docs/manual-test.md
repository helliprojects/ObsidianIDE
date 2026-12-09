# Preview acceptance checklist

Use a disposable vault and a non-administrator account. Record Obsidian version, OS/architecture, Python version, and theme.

- [ ] Install Windows x64 ZIP with no system Node/npm. Enable plugin without errors.
- [ ] Open examples/hello.py from visible vault; edit the prompt and Run; verify saved file, working directory, Unicode path, input, output, and exit code.
- [ ] Right-click a folder or file in Files, select New code, create both Python and JavaScript files, check duplicate and invalid names, and verify the editor opens.
- [ ] Open hello.js; Run; verify bundled Node and output. Run an intentional error and see stderr.
- [ ] Open a real shell, execute pwd / Get-Location, run a long command, use Ctrl+C and Stop. Test multiple sessions, switch tabs, close active and inactive tabs using their individual × controls, and reopen.
- [ ] Resize, hide/show (Ctrl/Cmd+J), change editor tabs, switch to Markdown and split panes, resize app window, restart; panel should remain below editors and height persist.
- [ ] Disable plugin during a running process; inspect OS process list for surviving bridge and descendants. Repeat with child processes. Do not use in classrooms until this is verified.
- [ ] Check dark/light themes and keyboard navigation. Verify Obsidian startup, reload, layout restore and no conflicts with other plugins.
- [ ] Test clean Windows 10/11 x64 machines. Windows Server GUI tests are automated; Linux/macOS validation is deferred. Unsupported architectures and pop-out windows are not claimed supported.
