const express = require("express");
const http = require("http");
const { Server } = require("socket.io");
const path = require("path");

const app = express();
const server = http.createServer(app);
const io = new Server(server);

const COLORS = ["#e74c3c", "#3498db", "#2ecc71", "#9b59b6", "#f1c40f", "#e67e22"];
let colorIndex = 0;

const users = {};
const history = [];
const redoStacks = {};
const activeStrokes = {};

app.use(express.static(path.join(__dirname, "../client")));
app.get("/", (_, res) =>
  res.sendFile(path.join(__dirname, "../client/index.html"))
);

io.on("connection", socket => {

  socket.on("user:join", username => {
    const color = COLORS[colorIndex++ % COLORS.length];
    users[socket.id] = { username, color };
    if (!redoStacks[socket.id]) redoStacks[socket.id] = [];
    redoStacks[socket.id].length = 0;


    socket.emit("user:init", { userId: socket.id, username, color });
    socket.emit("canvas:sync", history);
    socket.broadcast.emit("user:joined", { userId: socket.id, username, color });
  });

  // ───────────── STROKES ─────────────

  socket.on("stroke:start", ({ strokeId, color, width, tool, point }) => {
  activeStrokes[strokeId] = {
    id: strokeId,
    userId: socket.id,
    color,
    width,
    tool,
    points: [point]
  };

  socket.broadcast.emit("stroke:start", {
    strokeId,
    color,
    width,
    tool,
    point
  });
});

  socket.on("stroke:update", ({ strokeId, point }) => {
    const stroke = activeStrokes[strokeId];
    if (stroke) stroke.points.push(point);

    socket.broadcast.emit("stroke:update", { strokeId, point });
  });

  socket.on("stroke:end", strokeId => {
    const stroke = activeStrokes[strokeId];
    if (!stroke) return;

    history.push(stroke);
    if (!redoStacks[socket.id]) redoStacks[socket.id] = [];
    redoStacks[socket.id].length = 0;

    delete activeStrokes[strokeId];

    socket.broadcast.emit("stroke:end", strokeId);
    io.emit("canvas:sync", history);
  });

  // ───────────── USER-SCOPED UNDO ─────────────

  socket.on("undo:request", () => {
    const userId = socket.id;

    for (let i = history.length - 1; i >= 0; i--) {
      if (history[i].userId === userId) {
        redoStacks[userId].push(history.splice(i, 1)[0]);
        io.emit("canvas:sync", history);
        return;
      }
    }
  });
  
  socket.on("delete:mine", () => {
  for (let i = history.length - 1; i >= 0; i--) {
    if (history[i].userId === socket.id) {
      history.splice(i, 1);
    }
  }
  if (!redoStacks[socket.id]) redoStacks[socket.id] = [];
  redoStacks[socket.id].length = 0;

  io.emit("canvas:sync", history);
});

  // ───────────── USER-SCOPED REDO ─────────────
  
  socket.on("redo:request", () => {
    const redo = redoStacks[socket.id].pop();
    if (!redo) return;

    history.push(redo);
    io.emit("canvas:sync", history);
  });

  // ───────────── CURSOR ─────────────

  socket.on("cursor:move", pos => {
    const user = users[socket.id];
    if (!user) return;

    socket.broadcast.emit("cursor:move", {
      userId: socket.id,
      username: user.username,
      color: user.color,
      x: pos.x,
      y: pos.y
    });
  });

  socket.on("disconnect", () => {
    delete users[socket.id];
    delete redoStacks[socket.id];
    socket.broadcast.emit("user:left", socket.id);
  });
});

server.listen(3000, () => {
  console.log("Server running on port 3000");
});
