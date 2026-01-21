# Collaborative_canvas


- - Collaborative Canvas
A real-time multi-user collaborative drawing application built using HTML5 Canvas, Socket.IO, Express, and Node.js. Multiple users can join the same canvas, draw simultaneously, see each other’s cursors live, and manage their own drawing history with undo/redo and delete features.
- Features Overview
- Real-time collaborative drawing
- Multiple users with unique colors
- Live cursor tracking with usernames
- Brush & eraser tools
- Color palette & adjustable stroke width
- User-scoped undo & redo
- Delete only your own drawings
- Automatic canvas sync for new users
- Core Concepts
1. Client–Server Architecture
Client: HTML, CSS, JavaScript (Canvas API)
Server: Node.js + Express
Real-time Communication: Socket.IO (WebSockets)
The server acts as the single source of truth for canvas history, while clients handle rendering and user interactions.

2. Project Structure
collaborative-canvas/
│
├── client/
│   ├── index.html        # UI layout
│   ├── canvas.js         # Canvas drawing logic
│   ├── websocket.js      # Socket.IO client events
│   └── style.css         # Styling (not shown)
│
├── server/
│   └── server.js         # Express + Socket.IO server
│
├── package.json
└── README.md

3. Canvas System (canvas.js)
Dual Canvas Design
drawCanvas → Permanent drawings
cursorCanvas → Temporary live cursors
This separation avoids unnecessary redraws and improves performance.
Stroke Model
Each stroke contains:
{
  id,
  userId,
  color,
  width,
  tool,   // brush or eraser
  points  // array of {x, y}
}

4. Drawing Flow
mousedown → start stroke
mousemove → add points + draw segments
mouseup / mouseleave → end stroke
Eraser Logic
Uses:
globalCompositeOperation = "destination-out";
This removes pixels instead of drawing over them.

5. WebSocket Client (websocket.js)
Responsibilities
Handle user join/leave
Sync canvas history
Receive remote strokes
Track live cursors
Key Global States
users → connected users
strokes → full canvas history
remoteStrokePoints → in-progress strokes
cursors → live cursor positions
Important Events
Event	Purpose
user:join	User joins canvas
canvas:sync	Full redraw from server history
stroke:start/update/end	Real-time drawing sync
cursor:move	Live cursor tracking

6. Server Logic (server.js)
User Management
Assigns unique colors
Tracks usernames by socket ID
Cleans up on disconnect
Stroke Lifecycle
activeStrokes → strokes being drawn
history → completed strokes
redoStacks[userId] → user-scoped redo
Undo / Redo (User-Scoped)
Undo removes only the last stroke made by that user
Redo restores only that user’s removed strokes
Other users remain unaffected
Delete My Drawings
Removes all strokes belonging to the requesting user only.

7. Canvas Synchronization
Whenever a stroke ends or undo/redo happens:
io.emit("canvas:sync", history);
Clients then:
Clear canvas
Redraw every stroke in order
This guarantees state consistency for all users.

8. Cursor Tracking
Cursor position is emitted on mousemove
Other users see:
Colored dot
Username label
Cursors are rendered on a separate overlay canvas.

9. package.json
{
  "name": "collaborative-canvas",
  "scripts": {
    "start": "node server/server.js"
  },
  "dependencies": {
    "express": "^4.18.2",
    "socket.io": "^4.7.2"
  }
}

10. Future Improvements
Rooms / private canvases
Export canvas as image
Authentication
Pressure-sensitive drawing
Mobile & touch support

11. Summary
This project demonstrates:
Real-time systems
WebSockets & event-driven design
Canvas rendering optimization
Multi-user state management
It’s a strong foundation for whiteboards, design tools, and collaborative apps.
Happy Drawing! 