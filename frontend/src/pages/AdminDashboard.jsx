import { useEffect, useMemo, useState } from "react";
import { api } from "../api/axios";

function prettyError(err) {
    const data = err.response?.data;
    if (!data) return err.message;
    return data.message || JSON.stringify(data);
}

function badgeStatus(status) {
    const s = (status || "").toUpperCase();
    if (s === "CONFIRMED") return "badge badgeOk";
    if (s === "PENDING") return "badge badgeWarn";
    if (s === "CANCELLED") return "badge badgeErr";
    return "badge";
}

export default function AdminDashboard() {
    const [stats, setStats] = useState(null);
    const [users, setUsers] = useState([]);
    const [reservations, setReservations] = useState([]);
    const [toast, setToast] = useState({ type: "", text: "" });
    const [loading, setLoading] = useState(false);

    const load = async () => {
        setToast({ type: "", text: "" });
        setLoading(true);
        try {
            const [s, u, r] = await Promise.all([
                api.get("/api/admin/stats"),
                api.get("/api/admin/users"),
                api.get("/api/admin/reservations"),
            ]);
            setStats(s.data);
            setUsers(u.data || []);
            setReservations(r.data || []);
        } catch (err) {
            setToast({ type: "err", text: prettyError(err) });
        } finally {
            setLoading(false);
        }
    };

    useEffect(() => {
        load();
    }, []);

    const exportCsv = async () => {
        setToast({ type: "", text: "" });
        try {
            const res = await api.get("/api/admin/reservations/export", {
                responseType: "blob",
            });

            const blob = new Blob([res.data], { type: "text/csv;charset=utf-8;" });
            const url = window.URL.createObjectURL(blob);

            const a = document.createElement("a");
            a.href = url;
            a.download = "reservations.csv";
            document.body.appendChild(a);
            a.click();
            a.remove();

            window.URL.revokeObjectURL(url);
            setToast({ type: "ok", text: "Export CSV téléchargé ✅" });
        } catch (err) {
            setToast({ type: "err", text: prettyError(err) });
        }
    };

    const totals = useMemo(() => {
        const confirmed = reservations.filter(r => (r.status || "").toUpperCase() === "CONFIRMED").length;
        const pending = reservations.filter(r => (r.status || "").toUpperCase() === "PENDING").length;
        const cancelled = reservations.filter(r => (r.status || "").toUpperCase() === "CANCELLED").length;
        return { confirmed, pending, cancelled };
    }, [reservations]);

    return (
        <div style={{ marginTop: 16 }}>
            <div className="rowBetween">
                <div>
                    <h2 className="h2" style={{ marginBottom: 4 }}>Admin Dashboard</h2>
                    <div className="muted" style={{ fontSize: 13 }}>
                        Vue globale : stats, users, réservations, export CSV
                    </div>
                </div>

                <div className="row" style={{ gap: 10 }}>
                    <button className="btn" onClick={load} disabled={loading}>
                        {loading ? "⏳" : "🔄"} Refresh
                    </button>
                    <button className="btn btnPrimary" onClick={exportCsv}>
                        ⬇️ Export CSV
                    </button>
                </div>
            </div>

            {toast.text && (
                <div className={`toast ${toast.type === "err" ? "toastErr" : "toastOk"}`}>
                    {toast.type === "err" ? "❌ " : "✅ "} {toast.text}
                </div>
            )}

            {stats && (
                <div className="grid" style={{ marginTop: 12 }}>
                    <Kpi title="Total Events" value={stats.totalEvents} icon="📅" />
                    <Kpi title="Tickets vendus" value={stats.totalTicketsSold} icon="🎟️" />
                    <Kpi title="Revenus (MAD)" value={stats.totalRevenue} icon="💰" />
                    <div className="card">
                        <div className="muted">Réservations (status)</div>
                        <div style={{ display: "flex", gap: 10, marginTop: 10, flexWrap: "wrap" }}>
                            <span className="badge badgeOk">CONFIRMED: {totals.confirmed}</span>
                            <span className="badge badgeWarn">PENDING: {totals.pending}</span>
                            <span className="badge badgeErr">CANCELLED: {totals.cancelled}</span>
                        </div>
                    </div>
                </div>
            )}

            <div style={{ marginTop: 16 }} className="card">
                <div className="rowBetween">
                    <h3 className="h3" style={{ margin: 0 }}>Users</h3>
                    <span className="badge">{users.length} users</span>
                </div>
                <hr className="hr" />
                <Table
                    cols={["ID", "Username", "Email", "Roles"]}
                    rows={users.map((u) => [
                        u.id,
                        u.username,
                        u.email,
                        <span className="badge" key={u.id + "-roles"}>{(u.roles || []).join(", ")}</span>,
                    ])}
                />
            </div>

            <div style={{ marginTop: 16 }} className="card">
                <div className="rowBetween">
                    <h3 className="h3" style={{ margin: 0 }}>Reservations</h3>
                    <span className="badge">{reservations.length} réservations</span>
                </div>
                <hr className="hr" />
                <Table
                    cols={["ID", "User", "Event", "Tickets", "Status", "CreatedAt"]}
                    rows={reservations.map((r) => [
                        r.id,
                        r.user,
                        r.event,
                        <span className="badge badgeOk" key={r.id + "-t"}>{r.tickets}</span>,
                        <span className={badgeStatus(r.status)} key={r.id + "-s"}>{r.status}</span>,
                        <span className="muted" key={r.id + "-d"}>{r.createdAt}</span>,
                    ])}
                />
            </div>
        </div>
    );
}

function Kpi({ title, value, icon }) {
    return (
        <div className="card">
            <div className="rowBetween">
                <div className="muted">{title}</div>
                <span className="badge">{icon}</span>
            </div>
            <div style={{ fontSize: 32, fontWeight: 900, marginTop: 6 }}>{value ?? 0}</div>
        </div>
    );
}

function Table({ cols, rows }) {
    return (
        <div style={{ overflowX: "auto" }}>
            <table style={{ width: "100%", borderCollapse: "collapse" }}>
                <thead>
                <tr>
                    {cols.map((c) => (
                        <th
                            key={c}
                            style={{
                                textAlign: "left",
                                padding: 10,
                                borderBottom: "1px solid rgba(255,255,255,.12)",
                                whiteSpace: "nowrap",
                            }}
                        >
                            {c}
                        </th>
                    ))}
                </tr>
                </thead>
                <tbody>
                {rows.map((r, idx) => (
                    <tr key={idx}>
                        {r.map((cell, j) => (
                            <td
                                key={j}
                                style={{
                                    padding: 10,
                                    borderBottom: "1px solid rgba(255,255,255,.08)",
                                    color: "rgba(233,238,252,.90)",
                                    verticalAlign: "top",
                                    whiteSpace: "nowrap",
                                }}
                            >
                                {cell}
                            </td>
                        ))}
                    </tr>
                ))}
                </tbody>
            </table>
        </div>
    );
}
