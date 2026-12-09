#!/bin/bash
# Auto-healing localhost.run tunnel (no account, free tier).
# Keeps retrying until the tunnel prints its public URL, then holds it
# while it stays healthy (checked via the public URL itself).
# Writes the current public URL to tunnel-url.txt.
DIR="$HOME/workspace/demo-smc-online"
PORT="${1:-8091}"
LOG="$DIR/tunnel-lhr.log"
TMP="$DIR/tunnel-lhr.tmp"
URLFILE="$DIR/tunnel-url.txt"
SSH_OPTS=(-o StrictHostKeyChecking=no -o UserKnownHostsFile=/dev/null -o "ProxyCommand=python3 $DIR/bin/ssh_proxy.py %h %p" -o ServerAliveInterval=20 -o ServerAliveCountMax=3 -o ConnectTimeout=30)

while true; do
  rm -f "$TMP"
  ssh "${SSH_OPTS[@]}" -R 80:localhost:$PORT nokey@localhost.run > "$TMP" 2>&1 &
  SSHPID=$!
  URL=""
  for i in $(seq 1 60); do
    sleep 2
    URL=$(grep -aoE "https://[a-zA-Z0-9.-]+\.lhr\.life" "$TMP" 2>/dev/null | head -1)
    [ -n "$URL" ] && break
    kill -0 $SSHPID 2>/dev/null || break
  done
  if [ -n "$URL" ]; then
    echo "$URL" > "$URLFILE"
    cat "$TMP" >> "$LOG"
    # Hold the tunnel while it answers; restart after 3 failed checks.
    FAILS=0
    while kill -0 $SSHPID 2>/dev/null; do
      sleep 30
      if curl -sf --max-time 15 -o /dev/null "$URL/"; then
        FAILS=0
      else
        FAILS=$((FAILS + 1))
        [ "$FAILS" -ge 3 ] && break
      fi
    done
    kill $SSHPID 2>/dev/null
    wait $SSHPID 2>/dev/null
  else
    kill $SSHPID 2>/dev/null
    wait $SSHPID 2>/dev/null
  fi
  sleep 5
done
