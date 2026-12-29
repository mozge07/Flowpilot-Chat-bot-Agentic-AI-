import "./AgentsPage.css";
import CreateAgent from "./CreateAgent/CreateAgent.jsx";
import { apiFetch } from "../utils/api.js";
import { useState, useEffect } from "react";

function AgentsPage() {
    const [isCreating, setIsCreating] = useState(false);
    const [agents, setAgents] = useState([]);
    const [isLoading, setIsLoading] = useState(true);
    const [error, setError] = useState("");
    const [searchQuery, setSearchQuery] = useState("");
    const [statusFilter, setStatusFilter] = useState("all");

    // Fetch agents from the backend
    const fetchAgents = async (isRetry = false) => {
        // These updates happen only when retrying from a button click.
        if (isRetry) {
            setIsLoading(true);
            setError("");
        }

        try {
            const response = await apiFetch("/api/agents");
            const data = await response.json();

            if (!response.ok) {
                throw new Error(
                    data.message || "Failed to fetch agents"
                );
            }

            setAgents(data.agents || []);
            setError("");

        } catch (error) {
            console.error("Fetch Agents Error:", error);
            setError(error.message || "Something went wrong.");

        } finally {
            setIsLoading(false);
        }
    };

    // Initial fetch
    useEffect(() => {
        let isMounted = true;

        const loadAgents = async () => {
            try {
                const response = await apiFetch("/api/agents");
                const data = await response.json();

                if (!response.ok) {
                    throw new Error(
                        data.message || "Failed to fetch agents"
                    );
                }

                if (isMounted) {
                    setAgents(data.agents || []);
                    setError("");
                }

            } catch (error) {
                if (isMounted) {
                    console.error("Fetch Agents Error:", error);
                    setError(
                        error.message || "Something went wrong."
                    );
                }

            } finally {
                if (isMounted) {
                    setIsLoading(false);
                }
            }
        };

        loadAgents();

        return () => {
            isMounted = false;
        };
    }, []);

    // Search and status filtering
    const filteredAgents = agents.filter((agent) => {
        const query = searchQuery.toLowerCase().trim();

        const name = (agent.name || "").toLowerCase();
        const description = (agent.description || "").toLowerCase();
        const type = (agent.type || "").toLowerCase();
        const status = (agent.status || "draft").toLowerCase();

        const matchesSearch =
            name.includes(query) ||
            description.includes(query) ||
            type.includes(query);

        const matchesStatus =
            statusFilter === "all" ||
            status === statusFilter;

        return matchesSearch && matchesStatus;
    });

    // Display readable agent types
    const getAgentType = (type) => {
        const types = {
            support: "Customer Support",
            sales: "Sales Assistant",
            faq: "FAQ Assistant"
        };

        return types[type] || type || "Unknown";
    };

    if (isCreating) {
        return <CreateAgent />;
    }

    return (
        <section className="agents-page">

            <header className="agents-header">
                <div>
                    <h1>AI Agents</h1>
                    <p>Manage your AI Support agents.</p>
                </div>

                <button
                    className="create-agent-btn"
                    onClick={() => setIsCreating(true)}
                >
                    + Create New Agent
                </button>
            </header>

            <div className="agents-toolbar">

                <input
                    type="text"
                    placeholder="Search AI agents..."
                    className="agents-search"
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                />

                <select
                    className="agents-filter"
                    value={statusFilter}
                    onChange={(e) => setStatusFilter(e.target.value)}
                >
                    <option value="all">All Agents</option>
                    <option value="active">Active</option>
                    <option value="draft">Draft</option>
                    <option value="paused">Paused</option>
                </select>

            </div>

            {isLoading ? (

                <p className="no-agents-message">
                    Loading agents...
                </p>

            ) : error ? (

                <div className="no-agents-message">
                    <p>{error}</p>

                    <button
                        type="button"
                        onClick={() => fetchAgents(true)}
                    >
                        Try Again
                    </button>
                </div>

            ) : (

                <div className="agents-list">

                    {filteredAgents.length > 0 ? (

                        filteredAgents.map((agent) => (

                            <div
                                key={agent._id}
                                className="agent-card"
                            >

                                <div className="agent-card-header">

                                    <div>
                                        <h3>{agent.name}</h3>

                                        <span>
                                            {getAgentType(agent.type)}
                                        </span>
                                    </div>

                                    <div className="agent-card-actions">

                                        <span
                                            className={`agent-status ${(agent.status || "Draft").toLowerCase()}`}
                                        >
                                            {agent.status || "Draft"}
                                        </span>

                                    </div>

                                </div>

                                <p>{agent.description}</p>

                            </div>

                        ))

                    ) : (

                        <p className="no-agents-message">
                            {agents.length === 0
                                ? "No agents created yet. Create your first AI agent."
                                : "No agents found matching your search."
                            }
                        </p>

                    )}

                </div>

            )}

        </section>
    );
}

export default AgentsPage;
