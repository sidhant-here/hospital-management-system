"use client";
import { useState, useRef, useEffect } from "react";

const API = "http://localhost:8000";

interface DataCard {
  title: string;
  items: string[];
}

interface Message {
  role: "user" | "ai";
  text: string;
  cards?: DataCard[];
}

const QUICK_PROMPTS = [
  "Show today's appointments",
  "Show critical patients",
  "Check low stock medications",
  "Show active prescriptions",
  "Give me a summary",
];

export default function AIChatPage() {
  const [messages, setMessages] = useState<Message[]>([
    {
      role: "ai",
      text: "Hello, Doctor! 👋 I'm your AI Medical Assistant. Ask me about patients, appointments, medications, or anything else. You can also use the quick prompts below to get started!",
      cards: [],
    },
  ]);
  const [input, setInput] = useState("");
  const [isLoading, setIsLoading] = useState(false);
  const messagesEndRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);

  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
  };

  useEffect(() => {
    scrollToBottom();
  }, [messages, isLoading]);

  const sendMessage = async (text: string) => {
    if (!text.trim() || isLoading) return;

    const userMsg: Message = { role: "user", text: text.trim() };
    setMessages((prev) => [...prev, userMsg]);
    setInput("");
    setIsLoading(true);

    try {
      const res = await fetch(`${API}/api/ai/chat`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ message: text.trim() }),
      });
      const data = await res.json();

      // Simulate typing delay for premium feel
      await new Promise((resolve) => setTimeout(resolve, 800));

      const aiMsg: Message = {
        role: "ai",
        text: data.response,
        cards: data.cards,
      };
      setMessages((prev) => [...prev, aiMsg]);
    } catch {
      setMessages((prev) => [
        ...prev,
        {
          role: "ai",
          text: "Sorry, I couldn't connect to the server. Please make sure the backend is running on http://localhost:8000.",
          cards: [],
        },
      ]);
    } finally {
      setIsLoading(false);
      inputRef.current?.focus();
    }
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    sendMessage(input);
  };

  return (
    <div className="animate-fade-in" style={{ height: "100%", display: "flex", flexDirection: "column" }}>
      {/* Page Header */}
      <div style={{ marginBottom: "1.5rem" }}>
        <h1 style={{ fontSize: "1.875rem", display: "flex", alignItems: "center", gap: "0.5rem" }}>
          <svg fill="none" stroke="currentColor" viewBox="0 0 24 24" width="28" height="28" style={{ color: "var(--accent-color)" }}>
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M8 10h.01M12 10h.01M16 10h.01M9 16H5a2 2 0 01-2-2V6a2 2 0 012-2h14a2 2 0 012 2v8a2 2 0 01-2 2h-5l-5 5v-5z"></path>
          </svg>
          AI Medical Assistant
        </h1>
        <p style={{ color: "var(--text-secondary)" }}>
          Ask questions about patients, medications, appointments, or get a quick hospital summary.
        </p>
      </div>

      {/* Chat Container */}
      <div className="glass-card-static chat-container" style={{ flex: 1, padding: 0, overflow: "hidden" }}>
        {/* Messages */}
        <div className="chat-messages">
          {messages.map((msg, i) => (
            <div
              key={i}
              className={`chat-bubble ${msg.role === "user" ? "chat-bubble-user" : "chat-bubble-ai"}`}
            >
              {msg.role === "ai" && <div className="chat-sender">AI Assistant</div>}
              <div style={{ whiteSpace: "pre-line" }}>{msg.text}</div>
              {msg.cards && msg.cards.length > 0 && (
                <div>
                  {msg.cards.map((card, ci) => (
                    <div key={ci} className="chat-data-card">
                      <h4>{card.title}</h4>
                      <ul style={{ margin: 0, paddingLeft: "1.2rem" }}>
                        {card.items.map((item, ii) => (
                          <li key={ii} style={{ marginBottom: "0.25rem" }}>{item}</li>
                        ))}
                      </ul>
                    </div>
                  ))}
                </div>
              )}
            </div>
          ))}

          {/* Typing indicator */}
          {isLoading && (
            <div className="chat-bubble chat-bubble-ai">
              <div className="chat-sender">AI Assistant</div>
              <div className="chat-typing">
                <div className="chat-typing-dot"></div>
                <div className="chat-typing-dot"></div>
                <div className="chat-typing-dot"></div>
              </div>
            </div>
          )}
          <div ref={messagesEndRef} />
        </div>

        {/* Quick prompts */}
        <div className="chat-quick-prompts">
          {QUICK_PROMPTS.map((prompt, i) => (
            <button
              key={i}
              className="chat-quick-prompt"
              onClick={() => sendMessage(prompt)}
              disabled={isLoading}
            >
              {prompt}
            </button>
          ))}
        </div>

        {/* Input bar */}
        <form className="chat-input-bar" onSubmit={handleSubmit}>
          <input
            ref={inputRef}
            type="text"
            placeholder="Type your question here..."
            value={input}
            onChange={(e) => setInput(e.target.value)}
            disabled={isLoading}
          />
          <button type="submit" disabled={!input.trim() || isLoading}>
            <svg fill="none" stroke="currentColor" viewBox="0 0 24 24" width="20" height="20">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M12 19l9 2-9-18-9 18 9-2zm0 0v-8"></path>
            </svg>
          </button>
        </form>
      </div>
    </div>
  );
}
