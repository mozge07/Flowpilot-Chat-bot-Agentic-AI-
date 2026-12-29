import { useState, useEffect } from "react";
import { apiFetch } from "../utils/api.js";

function Conversations() {
    const [conversations, setConversations] = useState([]);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState("");

    useEffect(() => {
        const fetchConversations = async () => {
            try {
                const response = await apiFetch("/api/conversations");
                const data = await response.json();

                if (!response.ok) {
                    throw new Error(
                        data.message || "Failed to fetch conversations"
                    );
                }

                setConversations(data.conversations);

            } catch (error) {
                setError(error.message);
            } finally {
                setLoading(false);
            }
        };

        fetchConversations();
    }, []);

    if (loading) return <p>Loading conversations...</p>;

    if (error) return <p>Error: {error}</p>;

    return (
        <section className="conversations-page">
            <h1>Conversations</h1>
            <p>Manage your customer conversations.</p>

            {conversations.length === 0 ? (
                <p>No conversations found.</p>
            ) : (
                <div>
                    {conversations.map((conversation) => (
                        <div key={conversation._id}>
                            <h3>{conversation.title}</h3>
                            <p>Status: {conversation.status}</p>
                        </div>
                    ))}
                </div>
            )}
        </section>
    );
}

export default Conversations;
