#!/bin/bash
# Watchdog (idempotent): make sure the demo app supervisor is running.
# Safe to run every few minutes from cron.
# (ngrok retired 2026-12-09: its free agent cannot run behind this VM's
# egress proxy — ERR_NGROK_9009, proxy support is a paid feature.)
# (Tunnel cadangan localhost.run dihapus 2026-12-10 atas permintaan Oim:
# demo publik kini hanya di Railway.)
DIR="$HOME/workspace/demo-smc-online"
if ! pgrep -f "bin/run_app.sh" > /dev/null; then
  (nohup "$DIR/bin/run_app.sh" > "$DIR/app-supervisor.log" 2>&1 &)
fi
