
import "./Sidebar.css";
import { apiFetch } from "../utils/api.js";

function Sidebar({ activePage, setActivePage, onLogout }) {

  const handleLogout = async () => {
    try {
      const response = await apiFetch("/api/auth/logout", {
        method: "POST",
      });

      if (!response.ok) {
        throw new Error("Logout failed");
      }

      onLogout();

    } catch (error) {
      console.error("Logout error:", error);
    }
  };

  return (
    <aside className="sidebar">
      <div className="sidebar-header">
        <h2>FlowPilot</h2>
      </div>

      <button 
        className="new-chat"
        onClick={() => setActivePage("AI Agents")}
      >
        + Create AI Agent
      </button>

      <nav className="sidebar-nav">
        <button className={`nav-item ${activePage === "Overview" ? "active" : ""}`}
          onClick={() => setActivePage("Overview")}>Overview</button>

        <button className={`nav-item ${activePage === "AI Agents" ? "active" : ""}`}
          onClick={() => setActivePage("AI Agents")}>AI Agents</button>

        <button className={`nav-item ${activePage === "Conversations" ? "active" : ""}`}
          onClick={() => setActivePage("Conversations")}>Conversations</button>

        <button className={`nav-item ${activePage === "Knowledge Base" ? "active" : ""}`}
          onClick={() => setActivePage("Knowledge Base")}>Knowledge Base</button>

        <button className={`nav-item ${activePage === "Integrations" ? "active" : ""}`}
          onClick={() => setActivePage("Integrations")}>Integrations</button>

        <button className={`nav-item ${activePage === "Settings" ? "active" : ""}`}
          onClick={() => setActivePage("Settings")}>Settings</button>
      </nav>

      <div className="recent-section">
        <h2>Recent Activity</h2>

        <ul className="recent-list">
          <li>
            <span className="activity-dot"></span>
            <span>Dashboard created</span>
          </li>
          <li>
            <span className="activity-dot"></span>
            <span>Knowledge base updated</span>
          </li>
        </ul>
      </div>

      <div className="profile-section">
        <div className="profile-avatar">M</div>

        <div className="profile-info">
          <strong>Monish</strong>
          <span>Company Workspace</span>
        </div>

        <button className="logout-btn" onClick={handleLogout}>
          Logout
        </button>
      </div>
    </aside>
  );
}

export default Sidebar;
