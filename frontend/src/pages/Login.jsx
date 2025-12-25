import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { useAuth } from "../auth/AuthContext";

function prettyError(err) {
    const data = err?.response?.data;
    if (!data) return err?.message || "Erreur inconnue";
    if (typeof data === "string") return data;
    return data.message || JSON.stringify(data);
}

export default function Login() {
    const { login } = useAuth();
    const nav = useNavigate();

    const [form, setForm] = useState({ username: "", password: "", rememberMe: true });
    const [toast, setToast] = useState({ type: "", text: "" });
    const [loading, setLoading] = useState(false);

    const onChange = (e) => {
        const { name, value, type, checked } = e.target;
        setForm((p) => ({ ...p, [name]: type === "checkbox" ? checked : value }));
    };

    const handleLogin = async (e) => {
        e.preventDefault();
        setToast({ type: "", text: "" });

        const username = form.username.trim();
        if (!username || !form.password) {
            setToast({ type: "err", text: "Username et password sont obligatoires." });
            return;
        }

        setLoading(true);
        try {
            const loginPromise = login({
                username,
                password: form.password,
                rememberMe: !!form.rememberMe,
            });

            const timeoutPromise = new Promise((_, reject) =>
                setTimeout(() => reject(new Error("Timeout login (API non joignable)")), 12000)
            );

            await Promise.race([loginPromise, timeoutPromise]);

            setToast({ type: "ok", text: "Connecté ✅" });

            // ✅ navigation normale
            nav("/events", { replace: true });

            // ✅ fallback hard si jamais route guard re-bloque
            setTimeout(() => {
                if (window.location.pathname === "/login") {
                    window.location.href = "/events";
                }
            }, 150);
        } catch (err) {
            setToast({ type: "err", text: prettyError(err) });
        } finally {
            setLoading(false);
        }
    };

    return (
        <div className="auth-container">
            <div className="auth-card card">
                <div className="rowBetween" style={{ marginBottom: 20 }}>
                    <h2 className="auth-title" style={{ fontSize: '2rem', margin: 0 }}>Login</h2>
                    <span className="badge badgeType" style={{ background: '#e2e8f0', color: '#475569' }}>Welcome Back</span>
                </div>

                <div className="muted" style={{ marginBottom: 24 }}>
                    Enter your details to access your event dashboard.
                </div>

                {toast.text && (
                    <div className={`toast ${toast.type === "ok" ? "badge badgeOk" : "badge badgeErr"}`} style={{ width: '100%', marginBottom: 16, justifyContent: 'center' }}>
                        {toast.text}
                    </div>
                )}

                <form onSubmit={handleLogin}>
                    <div className="text-left">
                        <label>Username</label>
                        <input
                            className="field"
                            name="username"
                            placeholder="e.g. admin"
                            value={form.username}
                            onChange={onChange}
                            autoComplete="username"
                        />
                    </div>

                    <div className="text-left">
                        <label>Password</label>
                        <input
                            className="field"
                            name="password"
                            placeholder="••••••••"
                            type="password"
                            value={form.password}
                            onChange={onChange}
                            autoComplete="current-password"
                        />
                    </div>

                    <div className="rowBetween" style={{ marginTop: 16 }}>
                        <label className="muted" style={{ fontSize: 13, display: "flex", gap: 8, alignItems: "center", cursor: 'pointer' }}>
                            <input type="checkbox" name="rememberMe" checked={form.rememberMe} onChange={onChange} />
                            Remember me
                        </label>

                        <button className="btn btnPrimary" disabled={loading}>
                            {loading ? "Logging in..." : "Sign In"}
                        </button>
                    </div>

                    <div className="muted" style={{ fontSize: 13, marginTop: 24 }}>
                        New here? <Link to="/register" style={{ color: 'var(--primary)', fontWeight: 600 }}>Create an account</Link>
                    </div>
                </form>
            </div>
        </div>
    );
}
