import express from 'express';

const app = express();
const PORT = process.env.PORT || 3000;

// Almacén en memoria para salas y señales
const rooms = {};

// Cabeceras CORS dinámicas para que tu WordPress se conecte sin problemas
app.use((req, res, next) => {
  const origin = req.headers.origin || "*";
  res.setHeader("Access-Control-Allow-Origin", origin);
  res.setHeader("Access-Control-Allow-Methods", "GET, POST, OPTIONS, PUT, PATCH, DELETE");
  res.setHeader("Access-Control-Allow-Headers", "X-Requested-With,Content-Type,Authorization,Accept,Origin");
  res.setHeader("Access-Control-Allow-Credentials", "true");
  
  if (req.method === "OPTIONS") {
    return res.sendStatus(204);
  }
  next();
});

app.use(express.json());

// RUTAS API
app.get('/api/rooms/:roomId', (req, res) => {
  const { roomId } = req.params;
  res.json(rooms[roomId] || { roomId, participants: [] });
});

app.post('/api/rooms', (req, res) => {
  const { roomId, participantId, role } = req.body;
  if (!rooms[roomId]) {
    rooms[roomId] = { roomId, participants: [], signals: {} };
  }
  
  const room = rooms[roomId];
  if (!room.participants.some(p => p.id === participantId)) {
    room.participants.push({ id: participantId, role });
  }
  res.json({ success: true, participantId });
});

app.post('/api/rooms/:roomId/signal', (req, res) => {
  const { roomId } = req.params;
  const { from, to, signal } = req.body;
  if (rooms[roomId]) {
    if (!rooms[roomId].signals[to]) {
      rooms[roomId].signals[to] = [];
    }
    rooms[roomId].signals[to].push({ from, signal });
  }
  res.json({ success: true });
});

app.get('/api/rooms/:roomId/signal/:participantId', (req, res) => {
  const { roomId, participantId } = req.params;
  if (rooms[roomId] && rooms[roomId].signals[participantId]) {
    const pendingSignals = rooms[roomId].signals[participantId];
    rooms[roomId].signals[participantId] = [];
    return res.json(pendingSignals);
  }
  res.json([]);
});

app.post('/api/rooms/:roomId/leave', (req, res) => {
  const { roomId } = req.params;
  const { participantId } = req.body;
  if (rooms[roomId]) {
    rooms[roomId].participants = rooms[roomId].participants.filter(p => p.id !== participantId);
    if (rooms[roomId].signals[participantId]) {
      delete rooms[roomId].signals[participantId];
    }
    if (rooms[roomId].participants.length === 0) {
      delete rooms[roomId];
    }
  }
  res.json({ success: true });
});

app.listen(PORT, '0.0.0.0', () => {
  console.log(`Servidor de señalización activo en puerto ${PORT}`);
});