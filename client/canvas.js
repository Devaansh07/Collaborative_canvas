const drawCanvas = document.getElementById("drawCanvas");
const cursorCanvas = document.getElementById("cursorCanvas");

const drawCtx = drawCanvas.getContext("2d");
const cursorCtx = cursorCanvas.getContext("2d");

const colorPicker = document.getElementById("colorPicker");
const undoBtn = document.getElementById("undoBtn");
const redoBtn = document.getElementById("redoBtn");
const deleteBtn = document.getElementById("deleteBtn");
const toolSelect = document.getElementById("toolSelect");
const widthSlider = document.getElementById("widthSlider");

let drawing = false;
let currentStroke = null;
let currentColor = colorPicker ? colorPicker.value : "#000000";
let currentTool = "brush";
let currentWidth = 3;

function resizeCanvases() {
  drawCanvas.width = window.innerWidth;
  drawCanvas.height = window.innerHeight;
  cursorCanvas.width = window.innerWidth;
  cursorCanvas.height = window.innerHeight;

  clearAndFillCanvas();
}


function clearAndFillCanvas() {
  drawCtx.globalCompositeOperation = "source-over";
  drawCtx.fillStyle = "#f7f8fc";
  drawCtx.fillRect(0, 0, drawCanvas.width, drawCanvas.height);
}

window.addEventListener("resize", resizeCanvases);

if (colorPicker) {
  colorPicker.oninput = e => {
    currentColor = e.target.value;
  };
}
toolSelect.onchange = e => currentTool = e.target.value;
widthSlider.oninput = e => currentWidth = +e.target.value;

undoBtn.onclick = () => socket.emit("undo:request");
redoBtn.onclick = () => socket.emit("redo:request");
deleteBtn.onclick = () => socket.emit("delete:mine");

function drawSegment(from, to, stroke) {
  if (stroke.tool === "eraser") {
    drawCtx.globalCompositeOperation = "destination-out";
    drawCtx.strokeStyle = "rgba(0,0,0,1)";
  } else {
    drawCtx.globalCompositeOperation = "source-over";
    drawCtx.strokeStyle = stroke.color;
  }

  drawCtx.lineWidth = stroke.width;
  drawCtx.lineCap = "round";
  drawCtx.beginPath();
  drawCtx.moveTo(from.x, from.y);
  drawCtx.lineTo(to.x, to.y);
  drawCtx.stroke();
  drawCtx.globalCompositeOperation = "source-over";
}

drawCanvas.addEventListener("mousedown", e => {
  drawing = true;

  currentStroke = {
    id: crypto.randomUUID(),
    userId: socket.id,
    color: currentColor,
    width: currentWidth,
    tool: currentTool,
    points: [{ x: e.clientX, y: e.clientY }]
  };

  socket.emit("stroke:start", {
    strokeId: currentStroke.id,
    color: currentStroke.color,
    width: currentStroke.width,
    tool: currentStroke.tool,
    point: currentStroke.points[0]
  });
});

drawCanvas.addEventListener("mousemove", e => {
  socket.emit("cursor:move", { x: e.clientX, y: e.clientY });
  if (!drawing || !currentStroke) return;

  const point = { x: e.clientX, y: e.clientY };
  const prev = currentStroke.points.at(-1);
  currentStroke.points.push(point);

  drawSegment(prev, point, currentStroke);

  socket.emit("stroke:update", {
    strokeId: currentStroke.id,
    point
  });
});

drawCanvas.addEventListener("mouseup", endStroke);
drawCanvas.addEventListener("mouseleave", endStroke);

function endStroke() {
  if (!drawing) return;
  drawing = false;
  socket.emit("stroke:end", currentStroke.id);
  currentStroke = null;
}

function redrawStrokes() {
  clearAndFillCanvas();

  strokes.forEach(stroke => {
    for (let i = 1; i < stroke.points.length; i++) {
      drawSegment(stroke.points[i - 1], stroke.points[i], stroke);
    }
  });
}


function redrawCursors() {
  cursorCtx.clearRect(0, 0, cursorCanvas.width, cursorCanvas.height);
  Object.values(cursors).forEach(({ x, y, color, username }) => {
    cursorCtx.fillStyle = color;
    cursorCtx.beginPath();
    cursorCtx.arc(x, y, 4, 0, Math.PI * 2);
    cursorCtx.fill();
    cursorCtx.fillText(username, x + 8, y - 8);
  });
}

window.redrawStrokes = redrawStrokes;
window.redrawCursors = redrawCursors;
window.resizeCanvases = resizeCanvases;

// Palette color selection
document.querySelectorAll(".palette span").forEach(swatch => {
  swatch.addEventListener("click", () => {
    const color = swatch.dataset.color;
    if (!color) return;
    currentColor = color;
  });
});

