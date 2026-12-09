#!/bin/bash
# Supervisor for the demo app server: restarts node if it exits.
DIR="$HOME/workspace/demo-smc-online"
cd "$DIR"
while true; do
  PORT=8091 node server.js >> "$DIR/app.log" 2>&1
  sleep 3
done
