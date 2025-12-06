import { useState, useRef, useEffect } from 'react';
import axios from 'axios';
import './App.css';

function App() {
  const [messages, setMessages] = useState([
    { role: 'assistant', content: 'Hello! I am your AI agent. How can I help you today?' }
  ]);
  const [input, setInput] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [webhookUrl, setWebhookUrl] = useState('http://localhost:3001/api/webhook/my-test');
  const [sessionId, setSessionId] = useState('');
  const messagesEndRef = useRef(null);

  useEffect(() => {
    // Generate a random session ID if one doesn't exist
    const newSessionId = Math.random().toString(36).substring(7);
    setSessionId(newSessionId);
    console.log("Session ID:", newSessionId);
  }, []);

  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
  };

  useEffect(() => {
    scrollToBottom();
  }, [messages]);

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!input.trim() || isLoading) return;

    const userMessage = input.trim();
    setInput('');
    setMessages(prev => [...prev, { role: 'user', content: userMessage }]);
    setIsLoading(true);

    try {
      const response = await axios.post(webhookUrl, {
        message: userMessage,
        sessionId: sessionId,
        timestamp: new Date().toISOString()
      });

      // The Agent Builder should return a response. 
      // If the workflow is synchronous (Webhook -> Agent -> Webhook Response), we get it here.
      // If it's asynchronous, we might just get "Received".
      // For this dummy app, let's assume we get a JSON response with 'output' or 'response' or just the data.

      console.log("Agent Response:", response.data);

      let aiResponse = "Message received.";
      if (response.data && typeof response.data === 'object') {
        // Try to find the text response
        aiResponse = response.data.output || response.data.response || response.data.message || JSON.stringify(response.data);
      } else if (typeof response.data === 'string') {
        aiResponse = response.data;
      }

      setMessages(prev => [...prev, { role: 'assistant', content: aiResponse }]);

    } catch (error) {
      console.error("Error sending message:", error);
      setMessages(prev => [...prev, {
        role: 'assistant',
        content: `Error: ${error.message}. Make sure the Agent Builder is running and the Webhook URL is correct.`
      }]);
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="app-container">
      <header className="header">
        <h1>Agent Chat</h1>
        <div className="config-area">
          <input
            type="text"
            value={webhookUrl}
            onChange={(e) => setWebhookUrl(e.target.value)}
            className="config-input"
            placeholder="Webhook URL"
          />
        </div>
      </header>

      <div className="chat-area">
        {messages.map((msg, index) => (
          <div key={index} className={`message ${msg.role}`}>
            {msg.content}
          </div>
        ))}
        {isLoading && (
          <div className="message assistant">
            <div className="loading-dots">
              <div className="dot"></div>
              <div className="dot"></div>
              <div className="dot"></div>
            </div>
          </div>
        )}
        <div ref={messagesEndRef} />
      </div>

      <form className="input-area" onSubmit={handleSubmit}>
        <input
          type="text"
          value={input}
          onChange={(e) => setInput(e.target.value)}
          placeholder="Type a message..."
          className="message-input"
          disabled={isLoading}
        />
        <button type="submit" className="send-button" disabled={isLoading || !input.trim()}>
          Send
        </button>
      </form>
    </div>
  );
}

export default App;
