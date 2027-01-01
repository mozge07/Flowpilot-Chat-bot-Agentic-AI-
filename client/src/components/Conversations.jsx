import { useState, useEffect, useCallback, useRef } from "react";
import { apiFetch } from "../utils/api.js";
import "./Conversations.css";

function Conversations() {
    const [conversations, setConversations] = useState([]);
    const [agents, setAgents] = useState([]);
    const [selectedConversationId, setSelectedConversationId] = useState("");
    const [messagesResult, setMessagesResult] = useState(null);

    const [loading, setLoading] = useState(true);
    const [refreshing, setRefreshing] = useState(false);
    const [sending, setSending] = useState(false);
    const [showThinking, setShowThinking] = useState(false);
    const [messageInput, setMessageInput] = useState("");

    const [error, setError] = useState("");
    const [chatError, setChatError] = useState("");
    const [search, setSearch] = useState("");

    const messagesContainerRef = useRef(null);

    const fetchConversations = useCallback(async () => {
        try {
            const [conversationResponse, agentResponse] = await Promise.all([
                apiFetch("/api/conversations"),
                apiFetch("/api/agents"),
            ]);

            const [conversationData, agentData] = await Promise.all([
                conversationResponse.json(),
                agentResponse.json(),
            ]);

            if (!conversationResponse.ok) {
                throw new Error(
                    conversationData.message || "Failed to fetch conversations"
                );
            }

            if (!agentResponse.ok) {
                throw new Error(
                    agentData.message || "Failed to fetch agents"
                );
            }

            setError("");
            const updatedConversations = conversationData.conversations || [];

            setConversations(updatedConversations);
            setAgents(agentData.agents || []);

            setSelectedConversationId((currentId) =>
                currentId || updatedConversations[0]?._id || ""
            );

        } catch (error) {
            setError(
                error.message === "Failed to fetch"
                    ? "Unable to connect to the server. Please check your connection and try again."
                    : error.message || "Something went wrong."
            );
        } finally {
            setLoading(false);
            setRefreshing(false);
        }
    }, []);

    useEffect(() => {
        Promise.resolve().then(() => {
            fetchConversations();
        });
    }, [fetchConversations]);

    const selectedConversation =
        conversations.find(
            (conversation) =>
                conversation._id === selectedConversationId
        ) || conversations[0] || null;

    useEffect(() => {
        if (!selectedConversation?._id) return;

        let isActive = true;
        const conversationId = selectedConversation._id;

        Promise.resolve().then(async () => {
            try {
                const response = await apiFetch(
                    `/api/messages/${conversationId}`
                );

                const data = await response.json();

                if (!response.ok) {
                    throw new Error(
                        data.message || "Failed to fetch messages"
                    );
                }

                if (isActive) {
                    setMessagesResult({
                        conversationId,
                        messages: data.messages || [],
                        error: "",
                    });
                }
            } catch (error) {
                if (isActive) {
                    setMessagesResult({
                        conversationId,
                        messages: [],
                        error: error.message,
                    });
                }
            }
        });

        return () => {
            isActive = false;
        };
    }, [selectedConversation?._id]);

    useEffect(() => {
        const container = messagesContainerRef.current;

        if (!container) return;

        container.scrollTo({
            top: container.scrollHeight,
            behavior: "smooth",
        });
    }, [messagesResult?.messages, sending, showThinking, selectedConversationId]);   

    const getAgentName = (agentId) => {
        const agent = agents.find(
            (item) => item._id === agentId
        );

        return agent?.name || "Unknown Agent";
    };

    const formatDate = (date) => {
        if (!date) return "";

        return new Date(date).toLocaleString([], {
            dateStyle: "medium",
            timeStyle: "short",
        });
    };

    const filteredConversations = conversations.filter(
        (conversation) => {
            const agentName = getAgentName(conversation.agentId);

            return (
                conversation.title
                    ?.toLowerCase()
                    .includes(search.toLowerCase()) ||
                agentName.toLowerCase().includes(search.toLowerCase())
            );
        }
    );

    const handleRefresh = () => {
        setRefreshing(true);
        fetchConversations();
    };

    const handleSendMessage = async (event) => {
        event.preventDefault();

        const message = messageInput.trim();

        if (!message || !selectedConversation || sending) return;

        setSending(true);
        setShowThinking(false);

        const thinkingTimer = setTimeout(() => {
            setShowThinking(true);
        }, 350);
        setChatError("");
        setMessageInput("");

        const conversationId = selectedConversation._id;

        setMessagesResult((previous) => ({
            conversationId,
            messages: [
                ...(previous?.conversationId === conversationId
                    ? previous.messages
                    : []),
                {
                    _id: `temp-${Date.now()}`,
                    role: "user",
                    content: message,
                    createdAt: new Date().toISOString(),
                },
            ],
            error: "",
        }));

        try {
            const response = await apiFetch("/api/ai/chat", {
                method: "POST",
                headers: {
                    "Content-Type": "application/json",
                },
                body: JSON.stringify({
                    conversationId: selectedConversation._id,
                    message,
                }),
            });

            const data = await response.json();

            if (!response.ok) {
                throw new Error(
                    data.message || "AI could not process your message"
                );
            }

            setMessagesResult((previous) => ({
                conversationId,
                messages: [
                    ...(previous?.conversationId === conversationId
                        ? previous.messages
                        : []),
                    {
                        _id: `temp-assistant-${Date.now()}`,
                        role: "assistant",
                        content: data.reply,
                        createdAt: new Date().toISOString(),
                    },
                ],
                error: "",
            }));
        } catch (error) {
            setChatError(error.message);
            setMessageInput(message);
        } finally {
            setSending(false);
            fetchConversations();
            clearTimeout(thinkingTimer);
            setShowThinking(false);
        }
    };

    if (loading) {
        return (
            <section className="conversations-page">
                <p>Loading conversations...</p>
            </section>
        );
    }

    if (error) {
        return (
            <section className="conversations-page">
                <div className="conversations-error">
                    <p>{error}</p>
                    <button onClick={handleRefresh} disabled={refreshing}>
                        {refreshing ? "Retrying..." : "Try Again"}
                    </button>
                </div>
            </section>
        );
    }

    const messages =
        selectedConversation?._id &&
        messagesResult?.conversationId === selectedConversation._id
            ? messagesResult.messages
            : [];

    const messagesLoading =
        selectedConversation &&
        messagesResult?.conversationId !== selectedConversation._id;

    const messagesError =
        selectedConversation?._id &&
        messagesResult?.conversationId === selectedConversation._id
            ? messagesResult.error
            : "";

    return (
        <section className="conversations-page">
            <header className="conversations-header">
                <div>
                    <h1>Conversations</h1>
                    <p>Manage and review your customer interactions.</p>
                </div>

                <button
                    className="conversation-refresh-btn"
                    onClick={handleRefresh}
                    disabled={refreshing}
                >
                    {refreshing ? "Refreshing..." : "Refresh"}
                </button>
            </header>

            <div className="conversations-layout">
                <aside className="conversation-list-panel">
                    <div className="conversation-list-header">
                        <h2>All Conversations</h2>
                        <span>{conversations.length}</span>
                    </div>

                    <input
                        type="text"
                        className="conversation-search"
                        placeholder="Search conversations..."
                        value={search}
                        onChange={(event) => setSearch(event.target.value)}
                    />

                    <div className="conversation-list">
                        {filteredConversations.length === 0 ? (
                            <div className="conversation-empty-state">
                                <div className="conversation-empty-icon">💬</div>
                                <h3>No conversations yet</h3>
                                <p>
                                    Customer conversations will appear here
                                    when someone chats with your AI agent.
                                </p>
                            </div>
                        ) : (
                            filteredConversations.map((conversation) => (
                                <button
                                    type="button"
                                    key={conversation._id}
                                    className={`conversation-item ${
                                        selectedConversation?._id === conversation._id
                                            ? "selected"
                                            : ""
                                    }`}
                                    onClick={() => {
                                        setSelectedConversationId(conversation._id);
                                        setChatError("");
                                    }}
                                >
                                    <div className="conversation-item-top">
                                        <h3>
                                            {conversation.title || "New Conversation"}
                                        </h3>

                                        <span
                                            className={`conversation-status ${conversation.status}`}
                                        >
                                            {conversation.status}
                                        </span>
                                    </div>

                                    <p className="conversation-agent-name">
                                        {getAgentName(conversation.agentId)}
                                    </p>

                                    <span className="conversation-date">
                                        {formatDate(conversation.updatedAt)}
                                    </span>
                                </button>
                            ))
                        )}
                    </div>
                </aside>

                <main className="conversation-detail-panel">
                    {!selectedConversation ? (
                        <div className="conversation-detail-empty">
                            <h2>No conversation selected</h2>
                            <p>
                                Conversations will appear here when customers
                                start interacting with your agents.
                            </p>
                        </div>
                    ) : (
                        <>
                            <header className="conversation-detail-header">
                                <div>
                                    <h2>
                                        {selectedConversation.title || "New Conversation"}
                                    </h2>

                                    <p>
                                        Agent: {getAgentName(selectedConversation.agentId)}
                                    </p>
                                </div>

                                <span
                                    className={`conversation-status ${selectedConversation.status}`}
                                >
                                    {selectedConversation.status}
                                </span>
                            </header>

                            <div 
                                className="conversation-messages"
                                ref={messagesContainerRef}
                            >
                                {messagesLoading ? (
                                    <p className="conversation-empty">
                                        Loading messages...
                                    </p>
                                ) : messagesError ? (
                                    <p className="conversation-error-text">
                                        {messagesError}
                                    </p>
                                ) : messages.length === 0 ? (
                                    <p className="conversation-empty">
                                        No messages in this conversation yet.
                                    </p>
                                ) : (
                                    messages.map((message) => (
                                        <div
                                            key={message._id}
                                            className={`conversation-message ${message.role}`}
                                        >
                                            <span className="message-role">
                                                {message.role === "assistant"
                                                    ? "AI Assistant"
                                                    : "Customer"}
                                            </span>

                                            <p>{message.content}</p>

                                            <span className="message-time">
                                                {formatDate(message.createdAt)}
                                            </span>
                                        </div>
                                    ))
                                )}

                                {showThinking && (
                                    <div className="conversation-message assistant">
                                        <span className="message-role">
                                            AI Assistant
                                        </span>
                                        <p>Thinking...</p>
                                    </div>
                                )}
                            </div>

                            <form
                                className="conversation-composer"
                                onSubmit={handleSendMessage}
                            >
                                {chatError && (
                                    <p className="conversation-error-text">
                                        {chatError}
                                    </p>
                                )}

                                <div className="conversation-composer-input">
                                    <input
                                        type="text"
                                        placeholder="Message your AI agent..."
                                        value={messageInput}
                                        onChange={(event) =>
                                            setMessageInput(event.target.value)
                                        }
                                        disabled={sending}
                                    />

                                    <button
                                        type="submit"
                                        disabled={sending || !messageInput.trim()}
                                    >
                                        {sending ? "Sending..." : "Send"}
                                    </button>
                                </div>
                            </form>
                        </>
                    )}
                </main>
            </div>
        </section>
    );
}

export default Conversations;
