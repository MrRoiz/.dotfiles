# Machine resources

The machine is shared with my desktop, my apps and other agents. Never let a
command freeze it or get something killed for lack of memory.

- **Check before anything heavy:** builds, full test suites, dev servers,
  containers, browsers, local models, several agents at once, large downloads.
  Skip the check for light commands (reads, searches, git, one small test).
  ```bash
  free -h; uptime; nproc; df -h .
  ```
- **Fit the job to what is left.** Leave at least 2 GB of memory available and
  a few cores idle. Cap parallelism by default (`pytest -n 2`,
  `jest --maxWorkers=2`, `make -j2`); go to full speed only when a wide change
  or I call for it and the check shows room.
- **Not enough room?** Run a smaller scope, or one job at a time. If it still
  doesn't fit, don't start it: say what is short, what uses the most, and ask.
- **Reuse before starting:** look for a dev server, container or watcher that
  already runs instead of starting a second one.
- **Long jobs:** run them in the background and check memory once they are
  under way. Stop yours if less than 2 GB is available.
- **Clean up:** stop every process you started once it isn't needed. Never kill
  one you didn't start; ask.
