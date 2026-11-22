/**
 * Zero-Internet Local Wi-Fi / Hotspot WebSocket Relay for Ludo Royal & Prison.
 * Listens on 0.0.0.0:4568 so any iOS, Android, Phone, or Tablet on the same Wi-Fi/Hotspot (or ADB bridge) can play together.
 */
const http = require('http');
const { WebSocketServer } = require('ws');

const PORT = process.env.PORT || 4568;
const activeLobbies = new Map();

const server = http.createServer((req, res) => {
  res.writeHead(200, {
    'Content-Type': 'application/json',
    'Access-Control-Allow-Origin': '*',
  });
  if (req.url === '/lobbies') {
    res.end(JSON.stringify(Array.from(activeLobbies.values())));
    return;
  }
  res.end(
    JSON.stringify({
      status: 'ok',
      service: 'ludo-lan-relay',
      port: PORT,
      lobbies: activeLobbies.size,
    })
  );
});

const wss = new WebSocketServer({ server });

wss.on('connection', (ws) => {
  ws.on('message', (data) => {
    const text = data.toString();
    try {
      const parsed = JSON.parse(text);
      if (parsed && parsed.type === 'LOBBY_STATE' && parsed.lobby) {
        activeLobbies.set(parsed.roomCode, parsed.lobby);
      } else if (parsed && parsed.type === 'HOST_CLOSED' && parsed.roomCode) {
        activeLobbies.delete(parsed.roomCode);
      }
    } catch {
      // Ignore
    }
    wss.clients.forEach((client) => {
      if (client !== ws && client.readyState === 1) {
        client.send(text);
      }
    });
  });
});

server.listen(PORT, '0.0.0.0', () => {
  console.log(`[Ludo LAN Relay] Listening on ws://0.0.0.0:${PORT}`);
});
