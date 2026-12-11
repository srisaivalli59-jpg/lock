import express from 'express';
import http from 'http';
import path from 'path';
import { fileURLToPath } from 'url';
import { WebSocketServer } from 'ws';
import { createServer as createViteServer } from 'vite';
import { RoomManager } from './server/roomManager';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

async function startServer() {
  const app = express();
  const server = http.createServer(app);
  const PORT = Number(process.env.PORT) || 3000;
  const roomManager = new RoomManager();

  app.use(express.json());

  // Health endpoint with active room count & uptime
  app.get('/api/health', (_req, res) => {
    res.json({
      ok: true,
      game: 'LOCK!',
      activeRooms: roomManager.getActiveRoomCount(),
      uptimeSec: Math.round(process.uptime()),
    });
  });

  app.get('/favicon.ico', (_req, res) => {
    res.status(204).end();
  });

  // Authoritative WebSocket Server on /ws
  const wss = new WebSocketServer({ server, path: '/ws' });

  wss.on('connection', (ws) => {
    roomManager.registerClient(ws);

    ws.on('message', (data) => {
      const raw = typeof data === 'string' ? data : data.toString('utf8');
      try {
        const parsed = JSON.parse(raw) as { type?: string; rttMs?: number };
        if (parsed.type === 'rtt_report' && typeof parsed.rttMs === 'number') {
          roomManager.updateClientPing(ws, parsed.rttMs);
          return;
        }
      } catch {
        // Handled inside roomManager
      }
      roomManager.handleMessage(ws, raw);
    });

    ws.on('close', () => {
      roomManager.handleDisconnect(ws);
    });

    ws.on('error', () => {
      roomManager.handleDisconnect(ws);
    });
  });

  const isProd = process.env.NODE_ENV === 'production';

  if (!isProd) {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.resolve(__dirname, 'dist');
    app.use(express.static(distPath));
    app.get('*', (_req, res) => {
      res.sendFile(path.join(distPath, 'index.html'));
    });
  }

  server.listen(PORT, '0.0.0.0', () => {
    console.log(`LOCK! server listening on http://localhost:${PORT}`);
  });

  const shutdown = () => {
    roomManager.destroy();
    wss.close();
    server.close(() => process.exit(0));
  };
  process.on('SIGTERM', shutdown);
  process.on('SIGINT', shutdown);
}

startServer().catch((err) => {
  console.error('Failed to start LOCK! server:', err);
  process.exit(1);
});
