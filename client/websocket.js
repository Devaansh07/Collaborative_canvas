window.socket = io("http://localhost:3000");

window.remoteStrokePoints = {};
window.users = {};
window.cursors = {};
window.strokes = [];

const joinDiv = document.getElementById("join");
const joinBtn = document.getElementById("joinBtn");
const nameInput = document.getElementById("nameInput");
const controls = document.getElementById("controls");

joinBtn.onclick = () => {
  const name = nameInput.value.trim();
  if (!name) return;

  socket.emit("user:join", name);
  joinDiv.style.display = "none";
  controls.style.display = "flex";
  resizeCanvases();
};

socket.on("user:init", ({ userId, username, color }) => {
  users[userId] = { username, color };
});

socket.on("user:joined", ({ userId, username, color }) => {
  users[userId] = { username, color };
});

socket.on("user:left", (userId) => {
  delete users[userId];
  delete cursors[userId];
  redrawCursors();
});

socket.on("stroke:start", ({ strokeId, color, width, tool, point }) => {
  remoteStrokePoints[strokeId] = {
    points: [point],
    color,
    width,
    tool
  };
});

socket.on("stroke:update", ({ strokeId, point }) => {
  const stroke = remoteStrokePoints[strokeId];
  if (!stroke) return;

  const prev = stroke.points.at(-1);
  stroke.points.push(point);
  drawSegment(prev, point, stroke);
});


socket.on("stroke:end", (strokeId) => {
  delete remoteStrokePoints[strokeId];
});

socket.on("canvas:sync", (history) => {
  strokes.length = 0;
  history.forEach(s => strokes.push(s));
  redrawStrokes();
});

socket.on("cursor:move", ({ userId, x, y, color, username }) => {
  cursors[userId] = { x, y, color, username };
  redrawCursors();
});
