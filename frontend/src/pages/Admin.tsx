import { useState, useEffect, type FormEvent } from "react";
import { Link } from "react-router-dom";
import { toast } from "react-toastify";
import env from "../config/env";
import { FiUsers, FiCalendar, FiShield } from "react-icons/fi";
import { IoCarSportOutline } from "react-icons/io5";
import "./Admin.css";

async function verifyAdmin(token: string): Promise<boolean> {
    try {
        const response = await fetch(`${env.apiBaseUrl}/v1/admin/check`, {
            headers: { Authorization: `Bearer ${token}` },
        });
        if (!response.ok) return false;
        const data = await response.json();
        return Array.isArray(data.scopes) && data.scopes.includes("admin");
    } catch {
        return false;
    }
}

const Admin = () => {
    const [username, setUsername] = useState("");
    const [password, setPassword] = useState("");
    const [loading, setLoading] = useState(false);
    const [isAdmin, setIsAdmin] = useState(false);
    const [checking, setChecking] = useState(true);

    useEffect(() => {
        const token = localStorage.getItem("access_token");
        if (token) {
            verifyAdmin(token).then((valid) => {
                setIsAdmin(valid);
                setChecking(false);
            });
        } else {
            setChecking(false);
        }
    }, []);

    const handleLogin = async (e: FormEvent) => {
        e.preventDefault();
        setLoading(true);

        try {
            const body = new URLSearchParams();
            body.append("username", username);
            body.append("password", password);

            const response = await fetch(`${env.apiBaseUrl}/v1/user/sign-in`, {
                method: "POST",
                headers: { "Content-Type": "application/x-www-form-urlencoded" },
                body,
            });

            const data = await response.json();

            if (!response.ok) {
                let message: string;
                if (Array.isArray(data.detail)) {
                    message = data.detail.map((err: { msg: string }) => err.msg).join(", ");
                } else if (typeof data.detail === "string") {
                    message = data.detail;
                } else {
                    message = JSON.stringify(data);
                }
                throw new Error(message);
            }

            const isAdminUser = await verifyAdmin(data.access_token);
            if (!isAdminUser) {
                throw new Error("Access denied. Admin privileges required.");
            }

            localStorage.setItem("access_token", data.access_token);
            localStorage.setItem("refresh_token", data.refresh_token);
            setIsAdmin(true);
            setUsername("");
            setPassword("");
        } catch (err) {
            toast.error(err instanceof Error ? err.message : "Something went wrong.");
        } finally {
            setLoading(false);
        }
    };

    const handleLogout = async () => {
        const refreshToken = localStorage.getItem("refresh_token");

        if (refreshToken) {
            try {
                await fetch(`${env.apiBaseUrl}/v1/user/logout`, {
                    method: "POST",
                    headers: {
                        token: refreshToken,
                    },
                });
            } catch (err) {
                // Ignore errors - we'll clear localStorage regardless
                console.error("Logout API call failed:", err);
            }
        }

        localStorage.removeItem("access_token");
        localStorage.removeItem("refresh_token");
        setIsAdmin(false);
    };

    if (checking) {
        return (
            <div className="admin-page">
                <div className="spinner"></div>
            </div>
        );
    }

    if (isAdmin) {
        return (
            <div className="admin-page">
                <div className="admin-dashboard">
                    <div className="admin-dashboard-header">
                        <div>
                            <h1>Admin Dashboard</h1>
                            <p>Manage your application</p>
                        </div>
                        <button className="admin-logout-btn" onClick={handleLogout}>
                            Logout
                        </button>
                    </div>
                    <div className="admin-panels">
                        <div className="admin-panel">
                            <div className="admin-panel-icon">
                                <FiUsers size={28} />
                            </div>
                            <h3>Users</h3>
                            <p>Manage user accounts</p>
                        </div>
                        <Link to="/manage-fleet" className="admin-panel" style={{ textDecoration: "none", color: "inherit" }}>
                            <div className="admin-panel-icon">
                                <IoCarSportOutline size={28} />
                            </div>
                            <h3>Cars</h3>
                            <p>Manage vehicle fleet</p>
                        </Link>
                        <Link to='/admin-reservations'>
                            <div className="admin-panel">
                                <div className="admin-panel-icon">
                                    <FiCalendar size={28} />
                                </div>
                                <h3>Reservations</h3>
                                <p>View all bookings</p>
                            </div>
                        </Link>
                    </div>
                </div>
            </div>
        );
    }

    return (
        <div className="admin-page">
            <div className="admin-login-card">
                <div className="admin-login-header">
                    <div className="admin-login-icon">
                        <FiShield size={36} />
                    </div>
                    <h1>Admin Access</h1>
                    <p>Sign in with your admin credentials</p>
                </div>

                <form className="admin-login-form" onSubmit={handleLogin}>
                    <div className="form-group">
                        <label htmlFor="admin-username">Username</label>
                        <input
                            id="admin-username"
                            type="text"
                            placeholder="Admin username"
                            value={username}
                            onChange={(e) => setUsername(e.target.value)}
                            required
                        />
                    </div>
                    <div className="form-group">
                        <label htmlFor="admin-password">Password</label>
                        <input
                            id="admin-password"
                            type="password"
                            placeholder="Admin password"
                            value={password}
                            onChange={(e) => setPassword(e.target.value)}
                            required
                        />
                    </div>
                    <button type="submit" className="admin-login-btn" disabled={loading}>
                        {loading ? "Verifying..." : "Sign In"}
                    </button>
                </form>
            </div>
        </div>
    );
};

export default Admin;
