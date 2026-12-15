import React, { useEffect, useRef, useState } from "react";
import {
    MessageCircle,
    X,
    Send,
    Bot,
    User,
    RotateCcw,
    Loader2,
    AlertCircle
} from "lucide-react";
import API from "../services/api";
import "./Chatbot.css";

const STORAGE_KEY = "smarttopia_public_chatbot_messages";

const WELCOME_MESSAGE = {
    id: "welcome",
    role: "model",
    content:
        "Hello! Welcome to Smarttopia. How can I help you today? Ask me about courses, enrollment, certificates, or coding topics.",
    timestamp: ""
};

const QUICK_PROMPTS = [
    "What courses are available?",
    "How do certificates work?",
    "Help me pick a learning path"
];

const FALLBACK_ERROR_REPLY =
    "I'm having trouble connecting right now. You can browse our Courses page or reach our support team via Contact Us.";

function formatTime() {
    return new Date().toLocaleTimeString([], {
        hour: "2-digit",
        minute: "2-digit"
    });
}

function loadInitialMessages() {
    try {
        const raw = sessionStorage.getItem(STORAGE_KEY);
        if (raw) {
            const parsed = JSON.parse(raw);
            if (Array.isArray(parsed) && parsed.length > 0) {
                return parsed.slice(-30);
            }
        }
    } catch {
        // Ignore corrupted sessionStorage
    }
    return [{ ...WELCOME_MESSAGE, timestamp: formatTime() }];
}

function Chatbot() {
    const [isOpen, setIsOpen] = useState(false);
    const [messages, setMessages] = useState(loadInitialMessages);
    const [input, setInput] = useState("");
    const [loading, setLoading] = useState(false);
    const [errorNotice, setErrorNotice] = useState("");

    const toggleRef = useRef(null);
    const inputRef = useRef(null);
    const messagesEndRef = useRef(null);
    const abortControllerRef = useRef(null);

    // Persist chat history for current browser session
    useEffect(() => {
        try {
            sessionStorage.setItem(
                STORAGE_KEY,
                JSON.stringify(messages.slice(-30))
            );
        } catch {
            // Ignore storage quota errors
        }
    }, [messages]);

    // Auto-scroll on open, new messages, or typing indicator change
    useEffect(() => {
        if (isOpen) {
            messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
        }
    }, [messages, loading, isOpen]);

    // Focus input when opened; support Escape to close
    useEffect(() => {
        if (!isOpen) return;

        const timer = setTimeout(() => {
            inputRef.current?.focus();
        }, 80);

        const handleKeyDown = (e) => {
            if (e.key === "Escape") {
                setIsOpen(false);
                toggleRef.current?.focus();
            }
        };

        document.addEventListener("keydown", handleKeyDown);
        return () => {
            clearTimeout(timer);
            document.removeEventListener("keydown", handleKeyDown);
        };
    }, [isOpen]);

    // Cancel pending network requests on unmount
    useEffect(() => {
        return () => {
            abortControllerRef.current?.abort();
        };
    }, []);

    const submitText = async (rawText) => {
        const userText = rawText.trim();
        if (!userText || loading) return;

        const userMsg = {
            id: `u_${Date.now()}`,
            role: "user",
            content: userText,
            timestamp: formatTime()
        };

        const historyForApi = messages
            .filter((item) => item.id !== "welcome" && !item.isFallback)
            .slice(-8)
            .map((item) => ({
                role: item.role === "user" ? "user" : "model",
                content: item.content
            }));

        setMessages((prev) => [...prev, userMsg]);
        setInput("");
        setErrorNotice("");
        setLoading(true);

        abortControllerRef.current?.abort();
        const controller = new AbortController();
        abortControllerRef.current = controller;

        try {
            const response = await API.post(
                "/chatbot/chat",
                {
                    message: userText,
                    history: historyForApi
                },
                {
                    signal: controller.signal,
                    timeout: 30000
                }
            );

            const replyText = response.data?.reply?.trim();
            if (!replyText) {
                throw new Error("Assistant returned an empty response.");
            }

            setMessages((prev) => [
                ...prev,
                {
                    id: `m_${Date.now()}`,
                    role: "model",
                    content: replyText,
                    timestamp: formatTime()
                }
            ]);
        } catch (error) {
            if (error?.name === "CanceledError" || error?.code === "ERR_CANCELED") {
                return;
            }

            const status = error.response?.status;
            const serverMessage = error.response?.data?.message;
            const serverFallback = error.response?.data?.fallback_reply;

            const bannerText =
                status === 429
                    ? serverMessage || "Too many messages sent. Please wait a moment."
                    : serverMessage || "Unable to reach Smarttopia AI right now.";

            setErrorNotice(bannerText);
            setMessages((prev) => [
                ...prev,
                {
                    id: `f_${Date.now()}`,
                    role: "model",
                    content: serverFallback || FALLBACK_ERROR_REPLY,
                    timestamp: formatTime(),
                    isFallback: true
                }
            ]);
        } finally {
            setLoading(false);
        }
    };

    const handleFormSubmit = (e) => {
        e.preventDefault();
        submitText(input);
    };

    const handleClearChat = () => {
        abortControllerRef.current?.abort();
        setLoading(false);
        setErrorNotice("");
        const resetMessages = [{ ...WELCOME_MESSAGE, timestamp: formatTime() }];
        setMessages(resetMessages);
        try {
            sessionStorage.setItem(STORAGE_KEY, JSON.stringify(resetMessages));
        } catch {
            // Ignore storage errors
        }
    };

    const showQuickPrompts = messages.length === 1 && !loading;

    return (
        <div className="chatbot-container" aria-live="polite">
            <button
                ref={toggleRef}
                type="button"
                className={`chatbot-toggle ${isOpen ? "is-open" : ""}`}
                onClick={() => setIsOpen((prev) => !prev)}
                title={isOpen ? "Close Smarttopia AI" : "Chat with Smarttopia AI"}
                aria-label={isOpen ? "Close Smarttopia AI chat" : "Open Smarttopia AI chat"}
                aria-expanded={isOpen}
                aria-controls="smarttopia-chatbot-window"
            >
                {isOpen ? <X size={22} /> : <MessageCircle size={22} />}
                {!isOpen && <span className="chatbot-status-dot" aria-hidden="true" />}
            </button>

            {isOpen && (
                <section
                    id="smarttopia-chatbot-window"
                    className="chatbot-window"
                    role="dialog"
                    aria-label="Smarttopia AI Assistant"
                >
                    <header className="chatbot-header">
                        <div className="chatbot-header-info">
                            <div className="chatbot-header-avatar">
                                <Bot size={20} />
                            </div>
                            <div>
                                <h3>Smarttopia AI</h3>
                                <span>
                                    <span className="chatbot-online-pill" aria-hidden="true" />
                                    Online Assistant
                                </span>
                            </div>
                        </div>

                        <div className="chatbot-header-actions">
                            <button
                                type="button"
                                className="chatbot-icon-btn"
                                onClick={handleClearChat}
                                title="Start new chat"
                                aria-label="Clear chat history"
                            >
                                <RotateCcw size={17} />
                            </button>
                            <button
                                type="button"
                                className="chatbot-icon-btn"
                                onClick={() => {
                                    setIsOpen(false);
                                    toggleRef.current?.focus();
                                }}
                                title="Close chat"
                                aria-label="Close chat window"
                            >
                                <X size={19} />
                            </button>
                        </div>
                    </header>

                    {errorNotice && (
                        <div className="chatbot-error-banner" role="alert">
                            <div className="chatbot-error-text">
                                <AlertCircle size={15} />
                                <span>{errorNotice}</span>
                            </div>
                            <button
                                type="button"
                                onClick={() => setErrorNotice("")}
                                aria-label="Dismiss alert"
                            >
                                ×
                            </button>
                        </div>
                    )}

                    <div className="chatbot-messages">
                        {messages.map((message) => (
                            <div
                                key={message.id}
                                className={`chat-message ${
                                    message.role === "user" ? "user-message" : "bot-message"
                                } ${message.isFallback ? "is-fallback" : ""}`}
                            >
                                <div className="message-icon" aria-hidden="true">
                                    {message.role === "user" ? (
                                        <User size={16} />
                                    ) : (
                                        <Bot size={16} />
                                    )}
                                </div>

                                <div className="message-bubble-wrap">
                                    <div className="message-content">{message.content}</div>
                                    {message.timestamp && (
                                        <span className="message-time">{message.timestamp}</span>
                                    )}
                                </div>
                            </div>
                        ))}

                        {showQuickPrompts && (
                            <div className="chatbot-quick-prompts">
                                {QUICK_PROMPTS.map((prompt) => (
                                    <button
                                        key={prompt}
                                        type="button"
                                        className="chatbot-quick-chip"
                                        onClick={() => submitText(prompt)}
                                    >
                                        {prompt}
                                    </button>
                                ))}
                            </div>
                        )}

                        {loading && (
                            <div className="bot-typing" aria-label="Smarttopia AI is typing">
                                <div className="message-icon" aria-hidden="true">
                                    <Bot size={16} />
                                </div>
                                <div className="bot-typing-bubble">
                                    <span className="typing-dots" aria-hidden="true">
                                        <span />
                                        <span />
                                        <span />
                                    </span>
                                    <span>Smarttopia AI is typing...</span>
                                </div>
                            </div>
                        )}

                        <div ref={messagesEndRef} />
                    </div>

                    <form className="chatbot-input-area" onSubmit={handleFormSubmit}>
                        <input
                            ref={inputRef}
                            type="text"
                            placeholder="Ask me anything..."
                            aria-label="Message Smarttopia AI"
                            value={input}
                            onChange={(e) => setInput(e.target.value)}
                            maxLength={2000}
                            disabled={loading}
                        />

                        <button
                            type="submit"
                            disabled={!input.trim() || loading}
                            aria-label="Send message"
                            title="Send message"
                        >
                            {loading ? (
                                <Loader2 size={18} className="chatbot-spin" />
                            ) : (
                                <Send size={18} />
                            )}
                        </button>
                    </form>
                </section>
            )}
        </div>
    );
}

export default Chatbot;
