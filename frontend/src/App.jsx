import { Link, Routes, Route, Navigate } from "react-router-dom";
import { useEffect, useState } from "react";
import { useAuth } from "./auth/AuthContext";
import ProtectedRoute from "./auth/ProtectedRoute";
import { api } from "./api/axios";

import Login from "./pages/Login";
import Register from "./pages/Register";
import Events from "./pages/Events";
import EventDetail from "./pages/EventDetail";
import MyReservations from "./pages/MyReservations";
import AdminDashboard from "./pages/AdminDashboard";
import Notifications from "./pages/Notifications";

import "./App.css";

export default function App() {
    const { me, logout, hasRole } = useAuth();
    const [unread, setUnread] = useState(0);

    const isAdmin = hasRole("ROLE_ADMIN");
    const isOrganizer = hasRole("ROLE_ORGANIZER");
    const isUserOnly = hasRole("ROLE_USER") && !isAdmin && !isOrganizer;
    const canCreate = isOrganizer || isAdmin;

    useEffect(() => {
        if (!me) return;
        api.get("/api/notifications/my/unread-count")
            .then(res => setUnread(Number(res.data)))
            .catch(() => setUnread(0));
    }, [me]);

    return (
        <div className="container">
            <div className="nav">
                <div className="brand">Plateforme Event</div>

                <div className="navlinks">
                    {me && (
                        <>
                            <Link className="pill" to="/events">Events</Link>
                            {isUserOnly && <Link className="pill" to="/my-reservations">Mes réservations</Link>}
                            <Link className="pill" to="/notifications">
                                🔔 Notifications {unread > 0 && <b>({unread})</b>}
                            </Link>
                            {isAdmin && <Link className="pill" to="/admin">Admin</Link>}
                            {canCreate && <span className="pill muted">Create enabled</span>}
                        </>
                    )}
                </div>

                <div className="right">
                    {me && (
                        <>
                            <span className="badge badgeOk">
                                👤 {me.username} ({(me.roles || []).join(", ")})
                            </span>
                            <button className="btn btnDanger" onClick={logout}>Logout</button>
                        </>
                    )}
                </div>
            </div>

            <Routes>
                <Route path="/" element={<Navigate to={me ? "/events" : "/login"} />} />
                <Route path="/login" element={<Login />} />
                <Route path="/register" element={<Register />} />

                <Route path="/events" element={<ProtectedRoute><Events /></ProtectedRoute>} />
                <Route path="/events/:id" element={<ProtectedRoute><EventDetail /></ProtectedRoute>} />
                <Route path="/notifications" element={<ProtectedRoute><Notifications /></ProtectedRoute>} />

                <Route
                    path="/my-reservations"
                    element={
                        <ProtectedRoute>
                            {isUserOnly ? <MyReservations /> : <Navigate to="/events" />}
                        </ProtectedRoute>
                    }
                />

                <Route
                    path="/admin"
                    element={
                        <ProtectedRoute roles={["ROLE_ADMIN"]}>
                            <AdminDashboard />
                        </ProtectedRoute>
                    }
                />
            </Routes>
        </div>
    );
}
