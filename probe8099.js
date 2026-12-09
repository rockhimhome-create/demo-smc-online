const http = require('http');
http.createServer((req, res) => {
  res.writeHead(200, { 'Content-Type': 'text/plain; charset=utf-8' });
  res.end('PROBE-OK demo-smc-online tunnel test\n');
}).listen(8099, '127.0.0.1', () => console.log('probe listening on 8099'));
