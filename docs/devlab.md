# DevLab E2E integration
The local DevLab harness in tools/devlab is a pinned snapshot of the internal DevLab project. This avoids private cross-repository workflow access and checkout failures. The IDE source and synthetic fixtures remain in this repository. It builds/tests/packages the runtime, copies native bridge/runtime into a disposable vault, then starts actual Obsidian via WDIO on Windows.

Tests exercise opening files, clicking Run, interactive Python input/output, exit status, panel layout and persistence, hiding/showing, and JavaScript with the bundled Node. Assertions read the xterm buffer through the Obsidian runtime, not a simulated terminal. Tests may share the same session intentionally.

See Actions > Obsidian IDE E2E for test results and JSON diagnostics in the job logs. Screenshots, JUnit, DOM and driver logs are generated on the runner; opt in to a one-day diagnostic artifact via manual workflow dispatch when needed. macOS GUI tests and full visual comparisons remain future work.

Windows desktop E2E is the only enabled CI target for now. Linux GUI execution is deferred. The tests use real WebDriver keyboard and pointer events, check terminal output, and capture screenshots on both passing and failing tests. Test sessions are cleared between scenarios so one failure does not cascade into subsequent tests. Shell tests use PowerShell on Windows; Unix test code remains available for future re-enablement.

0.1.4 adds screenshot pixel checks (dark terminal background, light output pixels, visible active tab), hit-testing before pointer drag, disable/re-enable cleanup and light/dark theme checks. Pixel checks are smoke checks, not full visual regression baselines. Windows Server does not replace manual Windows 10/11 validation.

0.1.5 waits for the actual xterm DOM renderer instead of immediately asserting after a buffer update. Removed the synthetic pre-PTY command banner to avoid ConPTY cursor collisions. Theme test uses Obsidian's real toggle-light-dark command (Obsidian 1.10.3+). Still require passing GUI tests and manual classroom-machine review.
