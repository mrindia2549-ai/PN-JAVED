import express from "express";
import { createServer } from "http";
import { WebSocketServer, WebSocket } from "ws";
import { createServer as createViteServer } from "vite";
import path from "path";

async function startServer() {
  const app = express();
  const server = createServer(app);
  const wss = new WebSocketServer({ server });
  const PORT = 3000;

  // Store connected clients and pairings
  const clients = new Map<string, WebSocket>();
  const pairingCodes = new Map<string, string>(); // code -> parentDeviceId
  const pairings = new Map<string, string>();    // childId <-> parentId (bidirectional)

  wss.on("connection", (ws) => {
    let currentDeviceId = "";
    
    ws.on("message", (message) => {
      try {
        const data = JSON.parse(message.toString());
        
        if (data.type === "register") {
          currentDeviceId = data.deviceId;
          clients.set(currentDeviceId, ws);
          
          // If parent, register their pairing code
          if (data.role === 'parent' && data.pairingCode) {
            pairingCodes.set(data.pairingCode, currentDeviceId);
          }

          // If device was already paired, re-establish link
          if (data.pairedWith) {
            pairings.set(currentDeviceId, data.pairedWith);
            pairings.set(data.pairedWith, currentDeviceId);
            
            // Notify the other device if it's online
            const otherWs = clients.get(data.pairedWith);
            if (otherWs) {
              otherWs.send(JSON.stringify({ type: 'update_state', state: { isPaired: true } }));
            }
          }
          console.log(`Device registered: ${currentDeviceId} (${data.role})`);
          return;
        }

        if (data.type === "ping") {
          ws.send(JSON.stringify({ type: 'pong' }));
          return;
        }

        if (data.type === "pair_request") {
          const parentId = pairingCodes.get(data.code);
          if (parentId && clients.has(parentId)) {
            // Establish pairing
            pairings.set(currentDeviceId, parentId);
            pairings.set(parentId, currentDeviceId);
            
            // Notify both with each other's IDs
            ws.send(JSON.stringify({ type: 'pair_success', pairedWith: parentId }));
            const parentWs = clients.get(parentId);
            parentWs?.send(JSON.stringify({ type: 'update_state', state: { isPaired: true, pairedWith: currentDeviceId } }));
            
            console.log(`Successfully paired Child ${currentDeviceId} with Parent ${parentId}`);
          } else {
            ws.send(JSON.stringify({ type: 'error', message: 'Invalid or expired pairing code' }));
          }
          return;
        }

        // Targeted Routing: Send only to the paired device
        const targetId = pairings.get(currentDeviceId);
        if (targetId) {
          const targetWs = clients.get(targetId);
          if (targetWs && targetWs.readyState === WebSocket.OPEN) {
            targetWs.send(message.toString());
          }
        }
      } catch (e) {
        console.error("Failed to parse WS message", e);
      }
    });

    ws.on("close", () => {
      if (currentDeviceId) {
        clients.delete(currentDeviceId);
        // Clean up pairing codes if parent disconnects
        for (const [code, id] of pairingCodes.entries()) {
          if (id === currentDeviceId) pairingCodes.delete(code);
        }
        console.log(`Device disconnected: ${currentDeviceId}`);
      }
    });
  });

  // Vite middleware for development
  if (process.env.NODE_ENV !== "production") {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: "spa",
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.join(process.cwd(), 'dist');
    app.use(express.static(distPath));
    app.get('*', (req, res) => {
      res.sendFile(path.join(distPath, 'index.html'));
    });
  }

  server.listen(PORT, "0.0.0.0", () => {
    console.log(`GuardianSync Server running on http://localhost:${PORT}`);
  });
}

startServer();
