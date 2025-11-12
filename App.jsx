import React, { useEffect, useState, useRef } from 'react';
import { io } from 'socket.io-client';

// For dev, socket connects to same host:5000 if served separately
const SOCKET_URL = (process.env.NODE_ENV === 'production')
  ? undefined
  : 'http://localhost:5000';

function formatTime(ts) {
  const d = new Date(ts);
  return d.toLocaleTimeString();
}

export default function App() {
  const [socket, setSocket] = useState(null);
  const [connected, setConnected] = useState(false);
  const [username, setUsername] = useState('');
  const [joined, setJoined] = useState(false);
  const [messageText, setMessageText] = useState('');
  const [messages, setMessages] = useState([]);
  const [users, setUsers] = useState([]);
  const messagesRef = useRef(null);

  useEffect(() => {
    const s = io(SOCKET_URL);
    setSocket(s);

    s.on('connect', () => setConnected(true));
    s.on('disconnect', () => setConnected(false));

    s.on('message', (msg) => {
      setMessages(prev => [...prev, msg]);
    });

    s.on('users', (list) => {
      setUsers(list);
    });

    return () => {
      s.disconnect();
    };
  }, []);

  useEffect(() => {
    // scroll to bottom when messages update
    if (messagesRef.current) {
      messagesRef.current.scrollTop = messagesRef.current.scrollHeight;
    }
  }, [messages]);

  const handleJoin = () => {
    if (!username.trim() || !socket) return;
    socket.emit('join', username.trim());
    setJoined(true);
  };

  const sendMessage = () => {
    if (!messageText.trim() || !socket) return;
    socket.emit('message', { text: messageText.trim() });
    setMessageText('');
  };

  const handleKeyPress = (e) => {
    if (e.key === 'Enter') sendMessage();
  };

  return (
    <div className="chat-app">
      <header>
        <h1>Nimbus Chat (Socket.io)</h1>
        <div className={`status ${connected ? 'online' : 'offline'}`}>
          {connected ? 'Connected' : 'Disconnected'}
        </div>
      </header>

      {!joined ? (
        <div className="join-box">
          <input
            placeholder="Enter your name"
            value={username}
            onChange={(e) => setUsername(e.target.value)}
            onKeyDown={(e) => e.key === 'Enter' && handleJoin()}
          />
          <button onClick={handleJoin} disabled={!connected}>Join Chat</button>
          <p className="hint">Open multiple windows to test real-time messaging.</p>
        </div>
      ) : (
        <div className="chat-container">
          <aside className="sidebar">
            <h3>Users</h3>
            <ul>
              {users.map((u, i) => <li key={i}>{u}</li>)}
            </ul>
          </aside>

          <main className="chat-window">
            <div className="messages" ref={messagesRef}>
              {messages.map((m, idx) => (
                <div key={idx} className={`message ${m.from === username ? 'mine' : ''}`}>
                  <div className="meta">
                    <strong>{m.from}</strong>
                    <span className="time">{formatTime(m.time)}</span>
                  </div>
                  <div className="text">{m.text}</div>
                </div>
              ))}
            </div>

            <div className="composer">
              <input
                placeholder="Type a message..."
                value={messageText}
                onChange={(e) => setMessageText(e.target.value)}
                onKeyDown={handleKeyPress}
              />
              <button onClick={sendMessage}>Send</button>
            </div>
          </main>
        </div>
      )}

      <footer>
        <small>Built with Socket.io • Open multiple tabs to test</small>
      </footer>
    </div>
  );
}
