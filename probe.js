const http = require('http');
http.createServer((req, res) => {
  res.writeHead(200, { 'Content-Type': 'text/html; charset=utf-8' });
  res.end('<h1>PROBE OK</h1><p>demo-smc tunnel probe</p>');
}).listen(8091, '127.0.0.1', () => console.log('probe listening on 8091'));
