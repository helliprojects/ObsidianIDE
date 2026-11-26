# DevLab E2E integration
The reusable public DevLab workflow is pinned to a specific commit. The private IDE source, fixture and artifacts stay in this repository. No real student data. It builds/tests/packages the Linux runtime, copies native bridge/runtime into a disposable vault, then starts actual Obsidian using WDIO under Xvfb.

Tests exercise opening files, clicking Run, interactive Python input/output, exit status, panel layout and persistence, hiding/showing, and JavaScript with the bundled Node. Assertions read the xterm buffer through the Obsidian runtime, not a simulated terminal. Tests may share the same session intentionally.

See Actions > Obsidian IDE E2E for screenshots, logs, JUnit, DOM and JSON. Treat test failures as defects to investigate, not as a successful release. Windows/macOS GUI tests and visual comparisons are future work.

Windows desktop E2E and Linux run independently as a matrix. The tests use real WebDriver keyboard and pointer events, check terminal output, and capture screenshots on both passing and failing tests. Test sessions are cleared between scenarios so one failure does not cascade into subsequent tests. Shell tests use PowerShell on Windows and the default Unix shell on Linux.
