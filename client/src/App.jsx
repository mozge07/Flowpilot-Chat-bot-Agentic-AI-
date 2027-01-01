import {
    Routes,
    Route,
    Navigate,
    useNavigate,
    useLocation
} from "react-router-dom";
import { useState, useEffect } from "react";
import MainContent from "./components/MainContent.jsx";
import Sidebar from "./components/Sidebar.jsx";
import Login from "./components/Login.jsx";
import Register from "./components/Register.jsx";
import { apiFetch } from "./utils/api.js";
import "./App.css";

function App() {
    const navigate = useNavigate();
    const location = useLocation();

    const [isAuthenticated, setIsAuthenticated] = useState(false);
    const [checkingAuth, setCheckingAuth] = useState(true);
    const [backendUnavailable, setBackendUnavailable] = useState(false);

    const pageRoutes = {
        Overview: "/dashboard/overview",
        "AI Agents": "/dashboard/agents",
        Conversations: "/dashboard/conversations",
        "Knowledge Base": "/dashboard/knowledge-base",
        Integrations: "/dashboard/integrations",
        Settings: "/dashboard/settings"
    };

    const activePage =
        Object.keys(pageRoutes).find(
            (page) => pageRoutes[page] === location.pathname
        ) || "Overview";

    const setActivePage = (page) => {
        navigate(pageRoutes[page] || "/dashboard/overview");
    };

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

    const handleLogin = () => {
        setIsAuthenticated(true);
        navigate("/dashboard/overview", { replace: true });
    };

    const handleRegister = () => {
        setIsAuthenticated(true);
        navigate("/dashboard/overview", { replace: true });
    };

    const handleLogout = () => {
        setIsAuthenticated(false);
        navigate("/login", { replace: true });
    };

    if (checkingAuth) {
        return <div>Checking authentication...</div>;
    }

    const renderDashboard = () => (
        <div className="app-container">
            <Sidebar
                activePage={activePage}
                setActivePage={setActivePage}
                onLogout={handleLogout}
            />

            <MainContent
                activePage={activePage}
                setActivePage={setActivePage}
            />
        </div>
    );

    return (
        <Routes>
            <Route
                path="/login"
                element={
                    isAuthenticated ? (
                        <Navigate to="/dashboard/overview" replace />
                    ) : (
                        <Login
                            onLogin={handleLogin}
                            authSwitch={
                                <p className="auth-switch">
                                    Don't have an account?
                                    <button
                                        type="button"
                                        onClick={() => navigate("/register")}
                                    >
                                        Register
                                    </button>
                                </p>
                            }
                        />
                    )
                }
            />

            <Route
                path="/register"
                element={
                    isAuthenticated ? (
                        <Navigate to="/dashboard/overview" replace />
                    ) : (
                        <Register
                            onRegister={handleRegister}
                            authSwitch={
                                <p className="auth-switch">
                                    Already have an account?
                                    <button
                                        type="button"
                                        onClick={() => navigate("/login")}
                                    >
                                        Login
                                    </button>
                                </p>
                            }
                        />
                    )
                }
            />

            <Route
                path="/dashboard/*"
                element={
                    isAuthenticated || backendUnavailable ? (
                        renderDashboard()
                    ) : (
                        <Navigate to="/login" replace />
                    )
                }
            />

            <Route
                path="/"
                element={
                    <Navigate
                        to={
                            isAuthenticated
                                ? "/dashboard/overview"
                                : "/login"
                        }
                        replace
                    />
                }
            />

            <Route
                path="*"
                element={
                    <Navigate
                        to={
                            isAuthenticated
                                ? "/dashboard/overview"
                                : "/login"
                        }
                        replace
                    />
                }
            />
        </Routes>
    );
}

export default App;
