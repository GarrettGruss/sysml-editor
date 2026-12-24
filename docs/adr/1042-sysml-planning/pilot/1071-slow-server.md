# #1071: a server that answers late is not "no server" (branch `fix/slow-server`)

- **Change:** new requirements CLI-13 (`done`, four scenarios with tests) and CLI-14 (`done`, two scenarios). `discovery.rs` tells a dead record, a late server and an unreadable record apart; commands wait 25 x 200 ms (5 s, TBR) for a late one, then exit 4 (`sysml mcp`: an error per call) and write nothing.
- **Way:** one pull request with text, code and tests. No existing requirement in `cli.sysml` or OpenSpec (LSP-09 only says dead records are ignored and deleted) said anything against it, so no text changed, one added.
- **Cause, found in the code:** `live_records` deleted a record (and its socket) whenever the process was not live or the socket did not take a connection, and also when the file could not be read or parsed. So a refused or blocked connection, a read that fails while the file is replaced (Windows), or a pipe that is missing between two clients (the server made the next pipe instance only after handing out the first) removed a running server's record for good. The test waited for the record of the workspace; the project record was written after it. Which of these happened in the CI run cannot be told from the log.
- **Windows:** `tasklist` text search (slow, and a pid contained in another number counted as alive) is replaced by `OpenProcess`/`GetProcessTimes`, which also detects a reused pid. Not compiled or run here (no mingw); CI `rust-windows` is the check.
- **`plan.py check`:** found nothing; run at the end.
- **By hand:** choosing the next number (CLI-13), the satisfy (`HeadlessAccess`, where the evidence comment named `discovery.rs`), the `fmt`/`extract`/`check` order, regenerating the skills bundle. One existing test (`a_record_whose_socket_does_not_accept_is_removed...`) stated the old rule and was changed to a reused pid; nothing pointed from the requirements to it.
- **Guessed:** where a "TBR" value goes (in the doc text and in a code comment); whether a half-written record is a requirement (it is CLI-13.4); that `sysml mcp` should not exit at start for a late server.
- **Skill gap:** nothing says how to treat an existing test that encodes the behaviour being changed, or whether a bug fix needs a requirement at all.
- **Found by the review, not by a check:**
  - The likely cause of the CI run had stayed: `sysml mcp` looked only in its own folder, not above as the commands do. In a project whose record comes after the workspace's it worked on disk. That is CLI-14.
  - The server wrote its first record only after it had read the whole model; now before.
  - `sysml mcp` wrote on disk beside a server without a socket; the commands already refused.
  - A running server whose socket file was cleaned away, a pipe that refuses us, a clock that was set (WSL after a sleep), a record of a container or of the other side of WSL: each lost its record. The record now holds the start of the process and the host name.
  - The four scenarios of CLI-13 were true, and still the requirement did not reach its reason ("not behind an open editor"): the scenarios came from the code that was changed, not from the ways the fault can happen.
