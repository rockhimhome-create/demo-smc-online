#!/bin/bash
# Watchdog (idempotent): make sure the demo app supervisor and the tunnel
# supervisor are running. Safe to run every few minutes from cron.
DIR="$HOME/workspace/demo-smc-online"
if ! pgrep -f "bin/run_app.sh" > /dev/null; then
  (nohup "$DIR/bin/run_app.sh" > "$DIR/app-supervisor.log" 2>&1 &)
fi
if ! pgrep -f "bin/run_tunnel.sh" > /dev/null; then
  (nohup "$DIR/bin/run_tunnel.sh" 8091 > "$DIR/tunnel-launcher.log" 2>&1 &)
fi
