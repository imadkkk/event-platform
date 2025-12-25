const { useState, useEffect } = React;

const API_BASE = "http://localhost:8080"; // ton backend

// ---- Utilitaires token ----
const TOKEN_KEY = "eventvision_jwt";
const ROLE_KEY = "eventvision_role";
const USERNAME_KEY = "eventvision_username";

function saveAuth({ token, role, username }, rememberMe) {
    if (rememberMe) {
        localStorage.setItem(TOKEN_KEY, token);
        localStorage.setItem(ROLE_KEY, role || "");
        localStorage.setItem(USERNAME_KEY, username || "");
    }
}

function clearAuth() {
    localStorage.removeItem(TOKEN_KEY);
    localStorage.removeItem(ROLE_KEY);
    localStorage.removeItem(USERNAME_KEY);
}

// ---- App principale ----
function App() {
    const [activeTab, setActiveTab] = useState("login"); // login | register
    const [form, setForm] = useState({
        username: "",
        email: "",
        password: "",
        role: "USER",
        rememberMe: true
    });

    const [token, setToken] = useState(null);
    const [role, setRole] = useState(null);
    const [username, setUsername] = useState(null);

    const [loading, setLoading] = useState(false);
    const [errorMsg, setErrorMsg] = useState("");
    const [successMsg, setSuccessMsg] = useState("");

    const [events, setEvents] = useState([]);
    const [stats, setStats] = useState({
        totalEvents: 0,
        totalTicketsSold: 0,
        totalRevenue: 0
    });

    // Charger token depuis localStorage (remember me)
    useEffect(() => {
        const storedToken = localStorage.getItem(TOKEN_KEY);
        const storedRole = localStorage.getItem(ROLE_KEY);
        const storedUsername = localStorage.getItem(USERNAME_KEY);

        if (storedToken) {
            setToken(storedToken);
            setRole(storedRole || null);
            setUsername(storedUsername || null);
        }
    }, []);

    // Dès qu'on a un token, charger events + stats
    useEffect(() => {
        if (!token) return;
        fetchEvents();
        fetchStats();
    }, [token]);

    function handleChange(e) {
        const { name, value, type, checked } = e.target;
        setForm(prev => ({
            ...prev,
            [name]: type === "checkbox" ? checked : value
        }));
    }

    async function handleLogin(e) {
        e.preventDefault();
        setErrorMsg("");
        setSuccessMsg("");
        setLoading(true);

        try {
            const res = await fetch(`${API_BASE}/api/auth/login`, {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({
                    username: form.username,
                    password: form.password
                })
            });

            if (!res.ok) {
                throw new Error("Nom d'utilisateur ou mot de passe incorrect");
            }

            const body = await res.json(); // { token: "..." }
            const jwt = body.token;

            // Optionnel : récupérer /api/auth/me pour role + email
            let meRole = null;
            let meUsername = form.username;
            try {
                const meRes = await fetch(`${API_BASE}/api/auth/me`, {
                    headers: {
                        "Authorization": `Bearer ${jwt}`
                    }
                });
                if (meRes.ok) {
                    const me = await meRes.json();
                    meRole = (me.roles || [])[0] || null;
                    meUsername = me.username || meUsername;
                }
            } catch (ignored) {}

            setToken(jwt);
            setRole(meRole);
            setUsername(meUsername);
            saveAuth({ token: jwt, role: meRole, username: meUsername }, form.rememberMe);

            setSuccessMsg("Connexion réussie ✨");
        } catch (err) {
            setErrorMsg(err.message || "Erreur lors de la connexion");
        } finally {
            setLoading(false);
        }
    }

    async function handleRegister(e) {
        e.preventDefault();
        setErrorMsg("");
        setSuccessMsg("");
        setLoading(true);

        try {
            const res = await fetch(`${API_BASE}/api/auth/register`, {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({
                    username: form.username,
                    email: form.email,
                    password: form.password,
                    role: form.role // "USER" / "ORGANIZER" / "ADMIN"
                })
            });

            if (!res.ok) {
                const txt = await res.text();
                throw new Error(txt || "Erreur lors de l'inscription");
            }

            setSuccessMsg("Inscription réussie ✅ Vous pouvez vous connecter.");
            setActiveTab("login");
        } catch (err) {
            setErrorMsg(err.message || "Erreur lors de l'inscription");
        } finally {
            setLoading(false);
        }
    }

    async function fetchEvents() {
        try {
            const res = await fetch(`${API_BASE}/api/events`, {
                headers: token
                    ? { "Authorization": `Bearer ${token}` }
                    : {}
            });
            if (!res.ok) throw new Error();
            const data = await res.json();
            setEvents(data || []);
        } catch {
            // pas grave, on ne spam pas d'erreur à l'écran
        }
    }

    async function fetchStats() {
        try {
            const res = await fetch(`${API_BASE}/api/admin/stats`, {
                headers: token
                    ? { "Authorization": `Bearer ${token}` }
                    : {}
            });
            if (!res.ok) return;
            const data = await res.json();
            setStats({
                totalEvents: data.totalEvents || 0,
                totalTicketsSold: data.totalTicketsSold || 0,
                totalRevenue: data.totalRevenue || 0
            });
        } catch {
            // silencieux
        }
    }

    function handleLogout() {
        setToken(null);
        setRole(null);
        setUsername(null);
        clearAuth();
    }

    const isLoggedIn = !!token;

    return (
        <div className="app-shell">
            <header className="app-header">
                <div className="logo">
                    <div className="logo-circle">EV</div>
                    <div>
                        <div className="logo-text-title">EventVision</div>
                        <div className="logo-text-sub">
                            Plateforme d'événements – matchs, concerts, conférences
                        </div>
                    </div>
                </div>
                <div>
                    {isLoggedIn ? (
                        <div className="user-badge">
                            Connecté : <strong>{username || "Utilisateur"}</strong>
                            {role && <span className="tag-role">{role}</span>}
                            <button
                                className="btn-outline"
                                style={{ marginLeft: "8px" }}
                                onClick={handleLogout}
                            >
                                Déconnexion
                            </button>
                        </div>
                    ) : (
                        <span className="small-muted">
                            Connectez-vous pour voir vos événements et réservations
                        </span>
                    )}
                </div>
            </header>

            <main className="layout">
                {/* Auth */}
                <section className="auth-card">
                    <div className="auth-tabs">
                        <div
                            className={`auth-tab ${activeTab === "login" ? "active" : ""}`}
                            onClick={() => setActiveTab("login")}
                        >
                            Connexion
                        </div>
                        <div
                            className={`auth-tab ${activeTab === "register" ? "active" : ""}`}
                            onClick={() => setActiveTab("register")}
                        >
                            Inscription
                        </div>
                    </div>

                    {errorMsg && <div className="error-banner">{errorMsg}</div>}
                    {successMsg && <div className="success-banner">{successMsg}</div>}

                    {activeTab === "login" ? (
                        <form onSubmit={handleLogin}>
                            <div className="form-group">
                                <div className="form-label-row">
                                    <span>Nom d'utilisateur</span>
                                </div>
                                <input
                                    className="form-input"
                                    name="username"
                                    value={form.username}
                                    onChange={handleChange}
                                    required
                                />
                            </div>
                            <div className="form-group">
                                <div className="form-label-row">
                                    <span>Mot de passe</span>
                                </div>
                                <input
                                    className="form-input"
                                    type="password"
                                    name="password"
                                    value={form.password}
                                    onChange={handleChange}
                                    required
                                />
                            </div>

                            <div className="form-footer-row">
                                <label className="checkbox-remember">
                                    <input
                                        type="checkbox"
                                        name="rememberMe"
                                        checked={form.rememberMe}
                                        onChange={handleChange}
                                    />
                                    <span>Se souvenir de moi</span>
                                </label>
                                <span>JWT stocké en localStorage</span>
                            </div>

                            <button
                                className="btn-primary"
                                type="submit"
                                disabled={loading}
                            >
                                {loading ? "Connexion..." : "Se connecter"}
                            </button>

                            <p className="small-muted">
                                Votre token JWT n'est jamais affiché à l'écran, il est stocké
                                de façon discrète pour sécuriser vos appels API.
                            </p>
                        </form>
                    ) : (
                        <form onSubmit={handleRegister}>
                            <div className="form-group">
                                <div className="form-label-row">
                                    <span>Nom d'utilisateur</span>
                                </div>
                                <input
                                    className="form-input"
                                    name="username"
                                    value={form.username}
                                    onChange={handleChange}
                                    required
                                />
                            </div>
                            <div className="form-group">
                                <div className="form-label-row">
                                    <span>Email</span>
                                </div>
                                <input
                                    className="form-input"
                                    type="email"
                                    name="email"
                                    value={form.email}
                                    onChange={handleChange}
                                    required
                                />
                            </div>
                            <div className="form-group">
                                <div className="form-label-row">
                                    <span>Mot de passe</span>
                                </div>
                                <input
                                    className="form-input"
                                    type="password"
                                    name="password"
                                    value={form.password}
                                    onChange={handleChange}
                                    required
                                />
                            </div>
                            <div className="form-group">
                                <div className="form-label-row">
                                    <span>Rôle</span>
                                </div>
                                <select
                                    className="form-select"
                                    name="role"
                                    value={form.role}
                                    onChange={handleChange}
                                >
                                    <option value="USER">Utilisateur</option>
                                    <option value="ORGANIZER">Organisateur</option>
                                    <option value="ADMIN">Admin</option>
                                </select>
                            </div>

                            <button
                                className="btn-primary"
                                type="submit"
                                disabled={loading}
                            >
                                {loading ? "Création du compte..." : "Créer mon compte"}
                            </button>
                        </form>
                    )}
                </section>

                {/* Events + stats */}
                <section className="card">
                    <div className="card-title">Événements & statistiques</div>
                    <div className="card-sub">
                        Visualisez vos matchs, concerts et conférences, ainsi que les
                        indicateurs clés (tickets vendus, revenus, etc.).
                    </div>

                    <div className="stats-row">
                        <div className="stat-pill">
                            <div className="stat-label">Événements</div>
                            <div className="stat-value">{stats.totalEvents}</div>
                        </div>
                        <div className="stat-pill">
                            <div className="stat-label">Tickets vendus</div>
                            <div className="stat-value">{stats.totalTicketsSold}</div>
                        </div>
                        <div className="stat-pill">
                            <div className="stat-label">Revenus (MAD)</div>
                            <div className="stat-value">
                                {stats.totalRevenue.toLocaleString("fr-FR")}
                            </div>
                        </div>
                    </div>

                    <div className="card-sub">Événements disponibles</div>

                    <div className="event-list">
                        {events.length === 0 && (
                            <div className="small-muted">
                                Aucun événement pour le moment. Connectez-vous avec un compte
                                ORGANIZER ou ADMIN pour en créer, ou vérifiez que le backend
                                tourne bien.
                            </div>
                        )}

                        {events.map(ev => (
                            <div key={ev.id} className="event-item">
                                <div>
                                    <div className="event-info-title">
                                        {ev.title}
                                        {ev.type && (
                                            <span className="badge-type">{ev.type}</span>
                                        )}
                                    </div>
                                    <div className="event-info-meta">
                                        {ev.location} •{" "}
                                        {ev.eventDateTime
                                            ? ev.eventDateTime.replace("T", " ")
                                            : ""}
                                    </div>
                                </div>
                                <div>
                                    <button className="btn-outline">
                                        Détails / Réserver
                                    </button>
                                </div>
                            </div>
                        ))}
                    </div>
                </section>
            </main>
        </div>
    );
}

ReactDOM.createRoot(document.getElementById("root")).render(<App />);
