#!/usr/bin/env python3
"""ProxyCommand helper: tunnel one TCP connection through the VM egress
HTTP proxy using CONNECT. Credentials come from the https_proxy env var
at runtime and are never printed or stored."""
import socket
import base64
import os
import sys
import select
from urllib.parse import urlparse

host, port = sys.argv[1], int(sys.argv[2])
u = urlparse(os.environ.get("https_proxy", ""))
creds = f"{u.username}:{u.password}"
s = socket.create_connection(("hatch-egress-proxy", 3128), timeout=30)
req = (
    f"CONNECT {host}:{port} HTTP/1.1\r\n"
    f"Host: {host}:{port}\r\n"
    f"Proxy-Authorization: Basic {base64.b64encode(creds.encode()).decode()}\r\n\r\n"
)
s.sendall(req.encode())
resp = b""
while b"\r\n\r\n" not in resp:
    chunk = s.recv(4096)
    if not chunk:
        sys.exit(1)
    resp += chunk
if b"200" not in resp.split(b"\r\n")[0]:
    sys.exit(1)
s.setblocking(False)
while True:
    r, _, _ = select.select([sys.stdin.buffer, s], [], [])
    if sys.stdin.buffer in r:
        data = os.read(0, 65536)
        if not data:
            break
        s.sendall(data)
    if s in r:
        try:
            data = s.recv(65536)
        except BlockingIOError:
            data = b""
        if not data:
            break
        os.write(1, data)
