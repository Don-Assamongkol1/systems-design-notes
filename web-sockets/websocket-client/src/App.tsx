import { useEffect, useRef, useState } from "react";

// Define client message types
type ClientMessage =
  | { type: "chat_message"; payload: { text: string } }
  | { type: "toggle_color_ack"; payload: { newColorDark: boolean } };

export default function App() {
  const [messages, setMessages] = useState<string[]>([]);
  const [input, setInput] = useState("");
  const [isDark, setIsDark] = useState(false);
  const socketRef = useRef<WebSocket | null>(null);

  function addMessage(msg: string) {
    setMessages((prev) => [...prev, msg]);
  }

  // Send a typed message to server
  function sendTypedMessage(msg: ClientMessage) {
    if (socketRef.current && socketRef.current.readyState === WebSocket.OPEN) {
      socketRef.current.send(JSON.stringify(msg));
    }
  }

  useEffect(() => {
    const socket = new WebSocket("ws://localhost:8080");
    socketRef.current = socket;

    socket.addEventListener("open", () => {
      addMessage("Connected to server");
    });

    socket.addEventListener("message", (event) => {
      try {
        const data = JSON.parse(event.data);

        switch (data.type) {
          case "welcome":
            addMessage("Server: " + data.payload);
            break;

          case "update":
            addMessage(
              `Update: ${data.timestamp} - rand=${data.randomNumber.toFixed(3)}`
            );
            break;

          case "change_color":
            // toggle color
            setIsDark((prev) => {
              const newColorDark = !prev;

              // Optionally send back an ack message
              sendTypedMessage({
                type: "toggle_color_ack",
                payload: { newColorDark },
              });

              return newColorDark;
            });

            addMessage("Change color event received");
            break;

          default:
            addMessage("Server: " + event.data);
        }
      } catch {
        addMessage("Server: " + event.data);
      }
    });

    socket.addEventListener("close", () => {
      addMessage("Disconnected");
    });

    return () => {
      socket.close();
    };
  }, []);

  function sendMessage() {
    if (!input.trim()) return;

    // Wrap user input in a typed message
    sendTypedMessage({
      type: "chat_message",
      payload: { text: input },
    });

    addMessage("You: " + input);
    setInput("");
  }

  return (
    <div style={{ padding: 20, fontFamily: "sans-serif" }}>
      <h1>WebSocket React Client</h1>

      {/* 🔵 This box changes color */}
      <div
        style={{
          width: 200,
          height: 50,
          marginBottom: 20,
          borderRadius: 8,
          transition: "all 0.3s ease",
          background: isDark ? "#333" : "#ddd",
        }}
      />

      <div
        style={{
          border: "1px solid #ccc",
          height: 250,
          overflowY: "auto",
          padding: 10,
          marginBottom: 20,
        }}
      >
        {messages.map((m, i) => (
          <div key={i}>{m}</div>
        ))}
      </div>

      <input
        value={input}
        onChange={(e) => setInput(e.target.value)}
        placeholder="Type a message..."
        style={{ padding: 8, width: 250 }}
      />
      <button onClick={sendMessage} style={{ marginLeft: 10, padding: 8 }}>
        Send
      </button>
    </div>
  );
}
