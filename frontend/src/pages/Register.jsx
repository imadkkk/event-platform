import { useState } from "react";
import { api } from "../api/axios";

export default function Register() {
    const [form, setForm] = useState({
        username: "",
        email: "",
        password: "",
        role: "USER", // ✅ default
    });

    const [msg, setMsg] = useState("");

    const handleChange = (e) => {
        setForm({ ...form, [e.target.name]: e.target.value });
    };

    const handleRegister = async (e) => {
        e.preventDefault();
        setMsg("Inscription...");

        try {
            await api.post("/api/auth/register", {
                username: form.username,
                email: form.email,
                password: form.password,
                role: form.role, // ✅ "USER" ou "ORGANIZER"
            });

            setMsg("✅ Inscription réussie ! Tu peux te connecter.");
        } catch (err) {
            const data = err.response?.data;
            const message =
                data?.message ||
                (data?.errors ? JSON.stringify(data.errors) : null) ||
                err.message;

            setMsg("❌ " + message);
        }
    };

    return (
        <div className="auth-container">
            <div className="auth-card card">
                <div style={{ marginBottom: 20 }}>
                    <h2 className="auth-title" style={{ fontSize: '2rem', margin: 0 }}>Join Us</h2>
                    <span className="muted">Create your specialized account</span>
                </div>

                <form onSubmit={handleRegister}>
                    <div className="text-left">
                        <label>Username</label>
                        <input
                            className="field"
                            name="username"
                            placeholder="Choose a username"
                            value={form.username}
                            onChange={handleChange}
                        />
                    </div>

                    <div className="text-left">
                        <label>Email</label>
                        <input
                            className="field"
                            name="email"
                            placeholder="you@example.com"
                            value={form.email}
                            onChange={handleChange}
                        />
                    </div>

                    <div className="text-left">
                        <label>Password</label>
                        <input
                            className="field"
                            name="password"
                            type="password"
                            placeholder="Create a strong password"
                            value={form.password}
                            onChange={handleChange}
                        />
                    </div>

                    <div className="text-left">
                        <label>I want to...</label>
                        <select
                            className="field"
                            name="role"
                            value={form.role}
                            onChange={handleChange}
                        >
                            <option value="USER">Attend Events (User)</option>
                            <option value="ORGANIZER">Create Events (Organizer)</option>
                        </select>
                    </div>

                    <button className="btn btnPrimary" style={{ width: '100%', marginTop: 8 }}>
                        Create Account
                    </button>
                </form>

                {msg && (
                    <div className={`mt-4 badge ${msg.includes(" réussie") ? "badgeOk" : "badgeErr"}`} style={{ width: '100%', justifyContent: 'center' }}>
                        {msg}
                    </div>
                )}
            </div>
        </div>
    );
}
