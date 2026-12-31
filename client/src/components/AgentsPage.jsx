
import "./AgentsPage.css";
import CreateAgent from "./CreateAgent/CreateAgent.jsx";
import { apiFetch } from "../utils/api.js";
import { useState, useEffect, useCallback } from "react";

function AgentsPage() {
    const [isCreating, setIsCreating] = useState(false);
    const [agents, setAgents] = useState([]);
    const [isLoading, setIsLoading] = useState(true);
    const [error, setError] = useState("");

    const [searchQuery, setSearchQuery] = useState("");
    const [statusFilter, setStatusFilter] = useState("all");

    const [openMenuId, setOpenMenuId] = useState(null);
    const [isEditing, setIsEditing] = useState(false);
    const [selectedAgent, setSelectedAgent] = useState(null);
    const [isSaving, setIsSaving] = useState(false);
    const [busyAgentId, setBusyAgentId] = useState(null);

    // Fetch agents from the backend
    const fetchAgents = useCallback(async (signal) => {
        try {
            setError("");

            const response = await apiFetch("/api/agents", { signal });
            const data = await response.json();

            if (!response.ok) {
                throw new Error(data.message || "Failed to fetch agents");
            }

            setAgents(data.agents || []);
        } catch (error) {
            if (error.name === "AbortError") return;

            console.error("Fetch Agents Error:", error);
            setError(
                error.message === "Failed to fetch"
                    ? "Unable to connect to the server. Please check your connection and try again."
                    : error.message || "Something went wrong."
            );
        } finally {
            if (!signal?.aborted) {
                setIsLoading(false);
            }
        }
    }, []);

    // Initial fetch
    useEffect(() => {
        const controller = new AbortController();

        Promise.resolve().then(() => fetchAgents(controller.signal));

        return () => controller.abort();
    }, [fetchAgents]);

    // Close dropdown when clicking outside
    useEffect(() => {
        const handleClickOutside = (event) => {
            if (!event.target.closest(".agent-menu-container")) {
                setOpenMenuId(null);
            }
        };

        document.addEventListener("mousedown", handleClickOutside);

        return () => {
            document.removeEventListener("mousedown", handleClickOutside);
        };
    }, []);

    // Retry fetching agents
    const handleRetry = async () => {
        setIsLoading(true);
        await fetchAgents();
    };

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

    // Open edit form
    const handleEditAgent = (agent) => {
        setSelectedAgent({ ...agent });
        setIsEditing(true);
        setOpenMenuId(null);
    };

    // Save edited agent
    const handleSaveChanges = async () => {
        if (!selectedAgent.name.trim() || !selectedAgent.description.trim()) {
            alert("Agent name and description cannot be empty.");
            return;
        }

        try {
            setIsSaving(true);

            const response = await apiFetch(
                `/api/agents/${selectedAgent._id}`,
                {
                    method: "PUT",
                    headers: {
                        "Content-Type": "application/json"
                    },
                    body: JSON.stringify({
                        name: selectedAgent.name.trim(),
                        description: selectedAgent.description.trim(),
                        type: selectedAgent.type
                    })
                }
            );

            const data = await response.json();

            if (!response.ok) {
                throw new Error(data.message || "Failed to update agent");
            }

            setAgents((prevAgents) =>
                prevAgents.map((agent) =>
                    agent._id === selectedAgent._id
                        ? data.agent
                        : agent
                )
            );

            setIsEditing(false);
            setSelectedAgent(null);

            alert("Agent updated successfully!");
        } catch (error) {
            console.error("Update Agent Error:", error);
            alert(error.message || "Failed to update agent.");
        } finally {
            setIsSaving(false);
        }
    };

    // Cancel editing
    const handleCancelEdit = () => {
        setIsEditing(false);
        setSelectedAgent(null);
    };

    // Duplicate agent through the existing create API
    const duplicateAgent = async (agent) => {
        try {
            setBusyAgentId(agent._id);
            setOpenMenuId(null);

            const response = await apiFetch("/api/agents", {
                method: "POST",
                headers: {
                    "Content-Type": "application/json"
                },
                body: JSON.stringify({
                    name: `${agent.name} (Copy)`,
                    description: agent.description,
                    type: agent.type,
                    agentRole: agent.agentRole,
                    instructions: agent.instructions,
                    selectedFaqs: agent.selectedFaqs || [],
                    selectedDocuments: agent.selectedDocuments || [],
                    avatar: agent.avatar || "",
                    primaryColor: agent.primaryColor || "#7546DB",
                    welcomeMessage:
                        agent.welcomeMessage || "Hi! How can I help you today?",
                    widgetPosition: agent.widgetPosition || "bottom-right"
                })
            });

            const data = await response.json();

            if (!response.ok) {
                throw new Error(data.message || "Failed to duplicate agent");
            }

            setAgents((prevAgents) => [...prevAgents, data.agent]);

            alert("Agent duplicated successfully!");
        } catch (error) {
            console.error("Duplicate Agent Error:", error);
            alert(error.message || "Failed to duplicate agent.");
        } finally {
            setBusyAgentId(null);
        }
    };

    // Pause or activate agent
    const handleToggleStatus = async (agent) => {
        const newStatus = agent.status === "Active" ? "Paused" : "Active";

        try {
            setBusyAgentId(agent._id);
            setOpenMenuId(null);

            const response = await apiFetch(`/api/agents/${agent._id}`, {
                method: "PUT",
                headers: {
                    "Content-Type": "application/json"
                },
                body: JSON.stringify({
                    status: newStatus
                })
            });

            const data = await response.json();

            if (!response.ok) {
                throw new Error(data.message || "Failed to update agent status");
            }

            setAgents((prevAgents) =>
                prevAgents.map((item) =>
                    item._id === agent._id ? data.agent : item
                )
            );
        } catch (error) {
            console.error("Agent Status Error:", error);
            alert(error.message || "Failed to update agent status.");
        } finally {
            setBusyAgentId(null);
        }
    };

    // Delete agent
    const handleDeleteAgent = async (agent) => {
        const confirmed = window.confirm(
            `Are you sure you want to delete "${agent.name}"?`
        );

        if (!confirmed) {
            setOpenMenuId(null);
            return;
        }

        try {
            setBusyAgentId(agent._id);
            setOpenMenuId(null);

            const response = await apiFetch(`/api/agents/${agent._id}`, {
                method: "DELETE"
            });

            const data = await response.json();

            if (!response.ok) {
                throw new Error(data.message || "Failed to delete agent");
            }

            setAgents((prevAgents) =>
                prevAgents.filter((item) => item._id !== agent._id)
            );
        } catch (error) {
            console.error("Delete Agent Error:", error);
            alert(error.message || "Failed to delete agent.");
        } finally {
            setBusyAgentId(null);
        }
    };

    if (isCreating) {
        return (
            <CreateAgent  
                onCancel={() => setIsCreating(false)}
                onCreated={() => {
                    setIsCreating(false);
                    fetchAgents();
                }}
            />
        );
    }

    return (
        <section className="agents-page">

            <header className="agents-header">
                <div>
                    <h1>AI Agents</h1>
                    <p>Manage your AI Support agents.</p>
                </div>

                {!isEditing && (
                    <button
                        className="create-agent-btn"
                        onClick={() => setIsCreating(true)}
                    >
                        + Create New Agent
                    </button>
                )}
            </header>

            {!isEditing && (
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
            )}

            {isEditing && selectedAgent ? (

                // Edit Agent Form
                <div className="edit-agent-container">
                    <h2>Edit Agent</h2>

                    <div className="edit-agent-form">

                        <div className="form-group">
                            <label>Agent Name</label>

                            <input
                                type="text"
                                value={selectedAgent.name}
                                onChange={(e) =>
                                    setSelectedAgent({
                                        ...selectedAgent,
                                        name: e.target.value
                                    })
                                }
                            />
                        </div>

                        <div className="form-group">
                            <label>Agent Description</label>

                            <textarea
                                value={selectedAgent.description}
                                onChange={(e) =>
                                    setSelectedAgent({
                                        ...selectedAgent,
                                        description: e.target.value
                                    })
                                }
                            />
                        </div>

                        <div className="form-group">
                            <label>Agent Type</label>

                            <select
                                value={selectedAgent.type}
                                onChange={(e) =>
                                    setSelectedAgent({
                                        ...selectedAgent,
                                        type: e.target.value
                                    })
                                }
                            >
                                <option value="support">Customer Support</option>
                                <option value="sales">Sales</option>
                                <option value="faq">FAQ</option>
                            </select>
                        </div>

                    </div>

                    <div className="edit-agent-actions">

                        <button
                            type="button"
                            className="cancel-agent-btn"
                            onClick={handleCancelEdit}
                            disabled={isSaving}
                        >
                            Cancel
                        </button>

                        <button
                            type="button"
                            className="save-agent-btn"
                            onClick={handleSaveChanges}
                            disabled={isSaving}
                        >
                            {isSaving ? "Saving..." : "Save Changes"}
                        </button>

                    </div>
                </div>

            ) : (

                // Agent Cards
                <div className="agents-list">

                    {isLoading ? (

                        <p className="no-agents-message">
                            Loading agents...
                        </p>

                    ) : error ? (

                        <div className="no-agents-message">
                            <p>{error}</p>

                            <button type="button" onClick={handleRetry}>
                                Try Again
                            </button>
                        </div>

                    ) : filteredAgents.length > 0 ? (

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

                                        <div className="agent-menu-container">

                                            <button
                                                className="agent-menu-btn"
                                                type="button"
                                                disabled={busyAgentId === agent._id}
                                                onClick={() =>
                                                    setOpenMenuId(
                                                        openMenuId === agent._id
                                                            ? null
                                                            : agent._id
                                                    )
                                                }
                                            >
                                                ⋮
                                            </button>

                                            {openMenuId === agent._id && (
                                                <div className="agent-dropdown">

                                                    <ul className="agent-menu">

                                                        <li>
                                                            <button
                                                                type="button"
                                                                onClick={() => handleEditAgent(agent)}
                                                            >
                                                                Edit Agent
                                                            </button>
                                                        </li>

                                                        <li>
                                                            <button
                                                                type="button"
                                                                onClick={() => duplicateAgent(agent)}
                                                            >
                                                                Duplicate Agent
                                                            </button>
                                                        </li>

                        
                                                            <li>
                                                                <button
                                                                    type="button"
                                                                    onClick={() => handleToggleStatus(agent)}
                                                                >
                                                                    {agent.status === "Active"
                                                                        ? "Pause Agent"
                                                                        : "Activate Agent"}
                                                                </button>
                                                            </li>
                                                        

                                                        <li>
                                                            <button
                                                                type="button"
                                                                className="delete-action"
                                                                onClick={() => handleDeleteAgent(agent)}
                                                            >
                                                                Delete Agent
                                                            </button>
                                                        </li>

                                                    </ul>

                                                </div>
                                            )}

                                        </div>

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
