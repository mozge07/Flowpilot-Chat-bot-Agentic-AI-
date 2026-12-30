import "./MainContent.css";
import { useState, useEffect } from "react";
import { apiFetch } from "../utils/api.js";
import AgentsPage from "./AgentsPage.jsx";
import KnowledgeBase from "./KnowledgeBase.jsx";
import Conversations from "./Conversations.jsx";

function MainContent({ activePage, setActivePage  }) {
    const [agents, setAgents] = useState([]);
    const [conversationCount, setConversationCount] = useState(null);
    const [faqCount, setFaqCount] = useState(null);
    const [agentsLoading, setAgentsLoading] = useState(true);

    useEffect(() => {
        let isMounted = true;

        if (activePage !== "Overview") {
            return;
        }

        const fetchDashboardData = async () => {
            const requests = [
                {
                    path: "/api/agents",
                    update: (data) => setAgents(data.agents || [])
                },
                {
                    path: "/api/conversations",
                    update: (data) =>
                        setConversationCount(data.conversations?.length ?? 0)
                },
                {
                    path: "/api/faqs",
                    update: (data) =>
                        setFaqCount(data.faqs?.length ?? 0)
                }
            ];

            await Promise.all(
                requests.map(async ({ path, update }) => {
                    try {
                        const response = await apiFetch(path);
                        const data = await response.json();

                        if (!response.ok) {
                            throw new Error(data.message || `Failed to fetch ${path}`);
                        }

                        if (isMounted) {
                            update(data);
                        }
                    } catch (error) {
                        console.error(`Dashboard request failed (${path}):`, error);
                    }
                })
            );

            if (isMounted) {
                setAgentsLoading(false);
            }
        };

        fetchDashboardData();

        return () => {
            isMounted = false;
        };
    }, [activePage]);

    const activeAgents = agents.filter(
        (agent) => agent.status === "Active"
    ).length;

    const pausedAgents = agents.filter(
        (agent) => agent.status === "Paused"
    ).length;

    const draftAgents = agents.filter(
        (agent) => agent.status === "Draft"
    ).length;

    const getAgentType = (type) => {
        const types = {
            support: "Customer Support",
            sales: "Sales Assistant",
            faq: "FAQ Assistant"
        };

        return types[type] || type || "Unknown";
    };

    const pages = {
        Overview: (
            <section className="dashboard">

                <header className="dashboard-header">
                    <div>
                        <h1>Welcome back, Monish!</h1>
                        <p>Here's what's happening with your AI support.</p>
                    </div>

                    <button 
                        className="create-agent-btn"
                        onClick={() => setActivePage("AI Agents")}
                    >
                        + Create AI Agent
                    </button>
                </header>

                <div className="dashboard-cards">

                    <div className="dashboard-card">
                        <span>AI Agents</span>
                        <h2>{agentsLoading ? "..." : agents.length}</h2>
                        <p>Manage your AI agents</p>
                    </div>

                    <div className="dashboard-card">
                        <span>Conversations</span>
                        <h2>
                            {conversationCount === null ? "..." : conversationCount}
                        </h2>
                        <p>Customer interactions</p>
                    </div>

                    <div className="dashboard-card">
                        <span>Knowledge Base</span>
                        <h2>{faqCount === null ? "..." : faqCount}</h2>
                        <p>FAQs in your knowledge base</p>
                    </div>

                    <div className="dashboard-card">
                        <span>Active Agents</span>
                        <h2>{agentsLoading ? "..." : activeAgents}</h2>
                        <p>
                            {agentsLoading
                                ? "Loading status..."
                                : `${pausedAgents} Paused · ${draftAgents} Draft`}
                        </p>
                    </div>

                </div>

                <section className="agent-overview">
                    <h2>Your AI Agents</h2>
                    <p>Manage your customer support assistants.</p>

                    {agentsLoading ? (
                        <p>Loading agents...</p>
                    ) : agents.length === 0 ? (
                        <p>No agents created yet.</p>
                    ) : (
                        agents.map((agent) => (
                            <div
                                className="dashboard-agent-card"
                                key={agent._id}
                            >
                                <div>
                                    <h3>{agent.name}</h3>
                                    <span className="dashboard-agent-type">
                                        {getAgentType(agent.type)}
                                    </span>
                                    <p>Status: {agent.status || "Draft"}</p>
                                </div>

                                <span
                                    className={`dashboard-agent-status ${(agent.status || "Draft").toLowerCase()}`}
                                >
                                    {agent.status || "Draft"}
                                </span>
                            </div>
                        ))
                    )}
                </section>

            </section>
        ),

        "AI Agents": <AgentsPage />,
        Conversations: <Conversations />,
        "Knowledge Base": <KnowledgeBase />,
        Integrations: <h1>Integration</h1>,
        Settings: <h1>Setting</h1>
    };

    return (
        <main className="main-workspace">
            {pages[activePage]}
        </main>
    );
}

export default MainContent;
