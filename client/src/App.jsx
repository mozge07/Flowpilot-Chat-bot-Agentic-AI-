import { useState, useEffect } from "react";
import MainContent from "./components/MainContent.jsx";
import Sidebar from "./components/Sidebar.jsx";
import Login from "./components/Login.jsx";
import Register from "./components/Register.jsx";
import { apiFetch } from "./utils/api.js";
import "./App.css";

function App() {
    const [activePage, setActivePage] = useState(() => {
      return localStorage.getItem("flowpilot-active-page") || "Overview";
    });
    const [isAuthenticated, setIsAuthenticated] = useState(false);
    const [authMode, setAuthMode] = useState("login");
    const [checkingAuth, setCheckingAuth] = useState(true);
    const [backendUnavailable, setBackendUnavailable] = useState(false);

    useEffect(() => {
        const checkSession = async () => {
            try {
                const response = await apiFetch("/api/auth/me");

                if (response.ok) {
                    setIsAuthenticated(true);
                } else if (response.status === 401) {
                    setIsAuthenticated(false);
                } else {
                    console.error("Session check failed:", response.status);
                }
            } catch (error) {
                console.error("Backend unavailable:", error);
                setBackendUnavailable(true);
            } finally {
                setCheckingAuth(false);
            }
        };

        checkSession();
    }, []);

    useEffect(() => {
      localStorage.setItem("flowpilot-active-page", activePage);
    }, [activePage]);

    if (checkingAuth) {
        return <div>Checking authentication...</div>;
    }

    if (!isAuthenticated && !backendUnavailable) {
        const authSwitch = (
            <p className="auth-switch">
                {authMode === "login"
                    ? "Don't have an account?"
                    : "Already have an account?"}

                <button
                    type="button"
                    onClick={() =>
                        setAuthMode(
                            authMode === "login" ? "register" : "login"
                        )
                    }
                >
                    {authMode === "login" ? "Register" : "Login"}
                </button>
            </p>
        );

        return authMode === "login" ? (
            <Login
                onLogin={() => setIsAuthenticated(true)}
                authSwitch={authSwitch}
            />
        ) : (
            <Register
                onRegister={() => setIsAuthenticated(true)}
                authSwitch={authSwitch}
            />
        );
    }

    return (
        <div className="app-container">
            <Sidebar
                activePage={activePage}
                setActivePage={setActivePage}
                onLogout={() => {
                    setIsAuthenticated(false);
                    setAuthMode("login");
                }}
            />

            <MainContent 
                activePage={activePage} 
                setActivePage={setActivePage}
            />
        </div>
    );
}

export default App;
