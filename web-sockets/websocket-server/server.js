import { WebSocketServer } from "ws";

// Create a WebSocket server on port 8080
const wss = new WebSocketServer({ port: 8080 });

wss.on("connection", (socket) => {
  console.log("Client connected.");

  // Send a welcome message immediately
  socket.send(JSON.stringify({ type: "welcome", payload: "Hello client!" }));

  // Every 10 sec send update + color change event
  const interval = setInterval(() => {
    // Send update example
    socket.send(
      JSON.stringify({
        type: "update",
        timestamp: new Date().toISOString(),
        randomNumber: Math.random(),
      })
    );

    // Send new "change_color" event
    socket.send(
      JSON.stringify({
        type: "change_color",
      })
    );
  }, 10000);

  // Listen for messages from client
  socket.on("message", (message) => {
    console.log("Client says:", message.toString());
  });

  socket.on("close", () => {
    console.log("Client disconnected.");
    clearInterval(interval);
  });
});

console.log("WebSocket server running on ws://localhost:8080/");
