import { useEffect, useState } from "react";
import { api } from "../api/axios";

function fmtDate(s) {
    if (!s) return "—";
    const d = new Date(s);
    return isNaN(d.getTime()) ? s : d.toLocaleString();
}

export default function Notifications() {
    const [items, setItems] = useState([]);
    const [toast, setToast] = useState("");

    const load = async () => {
        setToast("");
        const res = await api.get("/api/notifications/my");
        setItems(res.data || []);
    };

    useEffect(() => {
        load().catch((e) => setToast(e?.response?.data?.message || e.message));
    }, []);

    const markRead = async (id) => {
        await api.post(`/api/notifications/${id}/read`);
        await load();
    };

    const readAll = async () => {
        await api.post("/api/notifications/my/read-all");
        await load();
    };

    return (
        <div style={{ marginTop: 16 }}>
            <div className="rowBetween">
                <div>
                    <h2 className="h2">Notifications</h2>
                    <div className="muted" style={{ marginTop: 4, fontSize: 13 }}>
                        Réservation / Paiement / Système
                    </div>
                </div>

                <button className="btn btnPrimary" onClick={readAll}>
                    ✅ Tout marquer lu
                </button>
            </div>

            {toast && <div className="toast toastErr">❌ {toast}</div>}

            {items.length === 0 && <div className="toast">Aucune notification.</div>}

            <div className="grid" style={{ marginTop: 12 }}>
                {items.map((n) => (
                    <div className="card" key={n.id} style={{ opacity: n.read ? 0.7 : 1 }}>
                        <div className="rowBetween">
                            <div>
                                <div className="badge badgeType">{n.type}</div>
                                <h3 className="h3" style={{ marginTop: 8 }}>{n.title}</h3>
                                <div className="muted" style={{ marginTop: 6 }}>{n.message}</div>
                                <div className="muted" style={{ marginTop: 10, fontSize: 12 }}>
                                    {fmtDate(n.createdAt)}
                                </div>
                            </div>

                            <div style={{ display: "flex", flexDirection: "column", gap: 8, alignItems: "flex-end" }}>
                                {!n.read ? (
                                    <button className="btn" onClick={() => markRead(n.id)}>👁️ Lu</button>
                                ) : (
                                    <span className="badge badgeOk">Lu ✅</span>
                                )}

                                {n.link ? (
                                    <a className="pill" href={n.link}>Ouvrir</a>
                                ) : null}
                            </div>
                        </div>
                    </div>
                ))}
            </div>
        </div>
    );
}
