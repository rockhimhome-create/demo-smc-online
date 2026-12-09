// proxy-preload.js
// Route all outbound TCP/TLS from this Node process through the VM egress
// HTTP proxy via CONNECT, so tunnel clients (localtunnel, tunnelmole) that
// ignore proxy env vars can still reach the internet.
// - Local targets (localhost / 127.0.0.1 / ::1 / no_proxy) bypass the proxy.
// - The proxy host itself bypasses (no recursion).
// - For net.connect, the 'connect' event is delayed until the CONNECT
//   handshake has completed, so callers never send data into the proxy.
// Usage: NODE_OPTIONS="-r <this file>" <node command>
'use strict';
const net = require('net');
const tls = require('tls');
const http = require('http');
const https = require('https');

const proxyEnv = process.env.SMC_EGRESS_PROXY || process.env.https_proxy || process.env.HTTPS_PROXY
  || process.env.http_proxy || process.env.HTTP_PROXY || '';
let proxyHost = 'hatch-egress-proxy';
let proxyPort = 3128;
let proxyAuth = '';
try {
  const u = new URL(proxyEnv);
  if (u.hostname) proxyHost = u.hostname;
  if (u.port) proxyPort = Number(u.port);
  if (u.username) {
    proxyAuth = 'Basic ' + Buffer.from(
      decodeURIComponent(u.username) + ':' + decodeURIComponent(u.password || '')
    ).toString('base64');
  }
} catch { /* keep defaults */ }

// Prevent HTTP clients (axios) from doing their own proxy handling: axios
// rewrites the request to the proxy host and sets an explicit Host header,
// which Node 24 rejects (Host must match the request authority). The proxy
// is applied by this preload instead, using the values captured above.
for (const k of ['https_proxy', 'HTTPS_PROXY', 'http_proxy', 'HTTP_PROXY',
  'ALL_PROXY', 'all_proxy', 'NODE_USE_ENV_PROXY']) {
  delete process.env[k];
}

const noProxyList = (process.env.no_proxy || process.env.NO_PROXY || '')
  .split(',').map(s => s.trim().toLowerCase()).filter(Boolean);

function isBypassHost(host) {
  if (!host) return true;
  const h = String(host).toLowerCase().replace(/^\[|\]$/g, '');
  if (h === 'localhost' || h === '127.0.0.1' || h === '::1' || h.startsWith('127.')) return true;
  if (h === proxyHost.toLowerCase()) return true;
  for (const p of noProxyList) {
    const pp = p.replace(/^\[|\]$/g, '');
    if (pp === '*' || h === pp || h.endsWith('.' + pp)) return true;
  }
  return false;
}

// Establish a CONNECT tunnel to targetHost:targetPort through the proxy.
// Resolves with a plain (unencrypted) socket ready for use.
function connectThroughProxy(targetHost, targetPort, cb) {
  let settled = false;
  const done = (err, sock) => { if (!settled) { settled = true; cb(err, sock); } };
  const sock = net.connect(proxyPort, proxyHost);
  const timer = setTimeout(() => {
    sock.destroy(new Error('proxy CONNECT timeout to ' + targetHost + ':' + targetPort));
  }, 25000);
  timer.unref && timer.unref();
  sock.once('error', (e) => { clearTimeout(timer); done(e); });
  sock.once('connect', () => {
    sock.write(
      'CONNECT ' + targetHost + ':' + targetPort + ' HTTP/1.1\r\n' +
      'Host: ' + targetHost + ':' + targetPort + '\r\n' +
      (proxyAuth ? 'Proxy-Authorization: ' + proxyAuth + '\r\n' : '') +
      '\r\n'
    );
  });
  let buf = Buffer.alloc(0);
  sock.on('data', function onData(chunk) {
    buf = Buffer.concat([buf, chunk]);
    const idx = buf.indexOf('\r\n\r\n');
    if (idx === -1) return;
    const head = buf.slice(0, idx).toString();
    const status = head.split('\r\n')[0] || '';
    sock.removeListener('data', onData);
    clearTimeout(timer);
    if (!status.includes('200')) {
      sock.destroy();
      done(new Error('proxy CONNECT failed: ' + status));
      return;
    }
    const rest = buf.slice(idx + 4);
    if (rest.length) sock.unshift(rest);
    done(null, sock);
  });
}

// ---- Patch http.Agent / https.Agent createConnection ----
// Called as createConnection(options, cb) in modern Node; older Node used
// (req, options, cb). Handle both.
function patchAgentCreateConnection(agentProto, useTLS) {
  const orig = agentProto.createConnection;
  agentProto.createConnection = function (...args) {
    let options, callback;
    if (typeof args[1] === 'function') { options = args[0]; callback = args[1]; }
    else { options = args[1]; callback = args[2]; }
    const host = options && (options.host || options.hostname);
    const port = (options && options.port) || (useTLS ? 443 : 80);
    if (!host || isBypassHost(host)) {
      return orig.apply(this, args);
    }
    const cleanHost = String(host).split(':')[0];
    connectThroughProxy(cleanHost, Number(port), (err, sock) => {
      if (err) { callback(err); return; }
      if (!useTLS) { callback(null, sock); return; }
      const tlsSock = tls.connect({
        socket: sock,
        servername: (options && options.servername) || cleanHost,
        rejectUnauthorized: options ? options.rejectUnauthorized !== false : true,
        ALPNProtocols: options ? options.ALPNProtocols : undefined,
      });
      tlsSock.once('error', (e) => callback(e));
      tlsSock.once('secureConnect', () => callback(null, tlsSock));
    });
    return undefined;
  };
}
patchAgentCreateConnection(http.Agent.prototype, false);
patchAgentCreateConnection(https.Agent.prototype, true);

// ---- Patch net.connect / net.createConnection ----
// Returns a Socket whose 'connect' fires only after the CONNECT handshake.
const origNetConnect = net.connect;
function patchedNetConnect(...args) {
  let options = {};
  let callback;
  if (args[0] !== null && typeof args[0] === 'object') {
    options = { ...args[0] };
    if (typeof args[1] === 'function') callback = args[1];
  } else if (typeof args[0] === 'string') {
    return origNetConnect.apply(net, args); // unix socket path: bypass
  } else if (typeof args[0] === 'number') {
    options.port = args[0];
    if (typeof args[1] === 'string') { options.host = args[1]; if (typeof args[2] === 'function') callback = args[2]; }
    else if (typeof args[1] === 'function') { callback = args[1]; }
  }
  const host = options.host || options.hostname || 'localhost';
  const port = options.port;
  if (!port || isBypassHost(host)) {
    return origNetConnect.apply(net, args);
  }
  const cleanHost = String(host).split(':')[0];
  const sock = new net.Socket(options);
  if (typeof callback === 'function') sock.once('connect', callback);
  // Swallow the premature 'connect' (TCP to proxy) until CONNECT is done.
  const origEmit = sock.emit.bind(sock);
  let handshakeDone = false;
  let connectPending = false;
  sock.emit = function (ev, ...a) {
    if (ev === 'connect' && !handshakeDone) { connectPending = true; return false; }
    return origEmit(ev, ...a);
  };
  const failTimer = setTimeout(() => {
    if (!handshakeDone) sock.destroy(new Error('proxy CONNECT timeout to ' + cleanHost + ':' + port));
  }, 25000);
  failTimer.unref && failTimer.unref();
  // Poll for TCP establishment (do not use the connect callback: it is swallowed).
  const iv = setInterval(() => {
    if (sock.destroyed) { clearInterval(iv); clearTimeout(failTimer); return; }
    if (!sock.connecting && !sock.pending) {
      clearInterval(iv);
      try {
        sock.write(
          'CONNECT ' + cleanHost + ':' + port + ' HTTP/1.1\r\n' +
          'Host: ' + cleanHost + ':' + port + '\r\n' +
          (proxyAuth ? 'Proxy-Authorization: ' + proxyAuth + '\r\n' : '') +
          '\r\n'
        );
      } catch (e) { clearTimeout(failTimer); sock.destroy(e); }
    }
  }, 5);
  let buf = Buffer.alloc(0);
  sock.on('data', function onData(chunk) {
    buf = Buffer.concat([buf, chunk]);
    const idx = buf.indexOf('\r\n\r\n');
    if (idx === -1) return;
    const head = buf.slice(0, idx).toString();
    const status = head.split('\r\n')[0] || '';
    sock.removeListener('data', onData);
    clearTimeout(failTimer);
    if (!status.includes('200')) {
      sock.destroy(new Error('proxy CONNECT failed: ' + status));
      return;
    }
    const rest = buf.slice(idx + 4);
    if (rest.length) sock.unshift(rest);
    handshakeDone = true;
    sock.emit = origEmit;
    if (connectPending) origEmit('connect');
  });
  sock.once('error', () => { clearInterval(iv); clearTimeout(failTimer); });
  sock.connect(proxyPort, proxyHost);
  return sock;
}
net.connect = patchedNetConnect;
net.createConnection = patchedNetConnect;
