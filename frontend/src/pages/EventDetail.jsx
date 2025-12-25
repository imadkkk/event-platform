import { useEffect, useMemo, useState } from "react";
import { useParams, Link, useNavigate } from "react-router-dom";
import { api } from "../api/axios";
import { useAuth } from "../auth/AuthContext";

function fmtDate(s) {
    if (!s) return "—";
    const d = new Date(s);
    return isNaN(d.getTime()) ? s : d.toLocaleString();
}

function badgeStatus(status) {
    const s = (status || "").toUpperCase();
    if (s === "CONFIRMED") return "badge badgeOk";
    if (s === "PENDING") return "badge badgeWarn";
    if (s === "CANCELLED") return "badge badgeErr";
    return "badge";
}

function prettyErr(err) {
    const data = err?.response?.data;
    return data?.message || err.message || "Erreur";
}

export default function EventDetail() {
    const { id } = useParams();
    const nav = useNavigate();
    const { hasRole } = useAuth();

    const [ev, setEv] = useState(null);
    const [reservations, setReservations] = useState([]);
    const [loading, setLoading] = useState(true);
    const [toast, setToast] = useState({ type: "", text: "" });

    const [editMode, setEditMode] = useState(false);
    const [form, setForm] = useState(null);
    const [saving, setSaving] = useState(false);
    const [deleting, setDeleting] = useState(false);

    const isOrganizerOrAdmin = hasRole("ORGANIZER") || hasRole("ADMIN");

    const loadAll = async () => {
        setLoading(true);
        setToast({ type: "", text: "" });

        try {
            const res = await api.get(`/api/events/${id}`);
            setEv(res.data);

            if (isOrganizerOrAdmin) {
                const r = await api.get(`/api/reservations/event/${id}`);
                setReservations(Array.isArray(r.data) ? r.data : []);
            } else {
                setReservations([]);
            }
        } catch (err) {
            setToast({ type: "err", text: prettyErr(err) });
        } finally {
            setLoading(false);
        }
    };

    useEffect(() => {
        loadAll();
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [id]);

    const totalTicketsReserved = useMemo(() => {
        return reservations.reduce((sum, r) => sum + Number(r.numberOfTickets || 0), 0);
    }, [reservations]);

    const startEdit = () => {
        if (!ev) return;
        setForm({
            title: ev.title || "",
            description: ev.description || "",
            type: ev.type || "FOOTBALL",
            eventDateTime: ev.eventDateTime ? ev.eventDateTime.slice(0, 16) : "",
            location: ev.location || "",
            totalTickets: ev.totalTickets ?? "",
            pricePerTicket: ev.pricePerTicket ?? "",
            organizerName: ev.organizerName || "",
            league: ev.league || "",
            participants: Array.isArray(ev.participants) ? ev.participants.join(", ") : "",
        });
        setEditMode(true);
    };

    const onChange = (e) => {
        const { name, value } = e.target;
        setForm((p) => ({ ...p, [name]: value }));
    };

    const save = async () => {
        setToast({ type: "", text: "" });

        if (!form.title.trim()) return setToast({ type: "err", text: "Titre obligatoire" });
        if (!form.location.trim()) return setToast({ type: "err", text: "Lieu obligatoire" });
        if (!form.eventDateTime) return setToast({ type: "err", text: "Date/heure obligatoire" });
        if (!form.organizerName.trim()) return setToast({ type: "err", text: "Organisateur obligatoire (FIFA/FRMF...)" });
        if (!form.league.trim()) return setToast({ type: "err", text: "Ligue obligatoire" });

        setSaving(true);
        try {
            await api.put(`/api/events/${id}`, {
                title: form.title.trim(),
                description: (form.description || "").trim(),
                type: form.type,
                eventDateTime: form.eventDateTime,
                location: form.location.trim(),
                totalTickets: Number(form.totalTickets),
                pricePerTicket: Number(form.pricePerTicket),
                organizerName: form.organizerName.trim(),
                league: form.league.trim(),
                participants: (form.participants || "")
                    .split(",")
                    .map((s) => s.trim())
                    .filter(Boolean),
            });

            setToast({ type: "ok", text: "Event modifié ✅" });
            setEditMode(false);
            await loadAll();
        } catch (err) {
            setToast({ type: "err", text: prettyErr(err) });
        } finally {
            setSaving(false);
        }
    };

    const del = async () => {
        if (!window.confirm("Supprimer cet événement ?")) return;
        setDeleting(true);
        try {
            await api.delete(`/api/events/${id}`);
            nav("/events", { replace: true });
        } catch (err) {
            setToast({ type: "err", text: prettyErr(err) });
        } finally {
            setDeleting(false);
        }
    };

    if (loading) {
        return (
            <div style={{ marginTop: 16 }} className="toast">
                <span className="spinner" style={{ marginRight: 10 }} /> Chargement...
            </div>
        );
    }

    if (!ev) {
        return (
            <div style={{ marginTop: 16 }}>
                <Link className="pill" to="/events">← Retour</Link>
                <div className="toast toastErr" style={{ marginTop: 12 }}>
                    ❌ Événement introuvable
                </div>
            </div>
        );
    }

    return (
        <div style={{ paddingTop: 10 }}>
            <div className="rowBetween">
                <Link className="pill" to="/events">← Retour</Link>
                <span className="badge badgeType">#{ev.id}</span>
            </div>

            {toast.text && (
                <div className={`toast ${toast.type === "ok" ? "toastOk" : "toastErr"}`}>
                    {toast.type === "ok" ? "✅ " : "❌ "} {toast.text}
                </div>
            )}

            <div className="card" style={{ marginTop: 12 }}>
                <div className="cardHeader">
                    <div>
                        <h2 className="h2" style={{ margin: 0 }}>{ev.title}</h2>
                        <div className="muted" style={{ marginTop: 6 }}>{ev.description || "—"}</div>
                    </div>
                    <div style={{ textAlign: "right" }}>
                        <div className="badge badgeType">📌 {ev.type}</div>
                        <div style={{ marginTop: 8 }} className="badge badgeOk">🎟️ {ev.totalTickets} tickets</div>
                    </div>
                </div>

                <hr className="hr" />

                <div style={{ lineHeight: 2 }}>
                    <div className="rowBetween">
                        <span className="muted">📅 Date</span>
                        <span>{fmtDate(ev.eventDateTime)}</span>
                    </div>
                    <div className="rowBetween">
                        <span className="muted">📍 Lieu</span>
                        <span>{ev.location || "—"}</span>
                    </div>

                    <div className="rowBetween">
                        <span className="muted">🏢 Organisateur</span>
                        <span><b>{ev.organizerName || "—"}</b></span>
                    </div>
                    <div className="rowBetween">
                        <span className="muted">🏆 Ligue</span>
                        <span>{ev.league || "—"}</span>
                    </div>

                    <div className="rowBetween">
                        <span className="muted">👤 Créé par</span>
                        <span className="muted">{ev.organizerUsername || "—"}</span>
                    </div>

                    <div style={{ marginTop: 8 }}>
                        <div className="muted" style={{ marginBottom: 6 }}>🧩 Participants</div>
                        {ev.participants && ev.participants.length > 0 ? (
                            <div style={{ display: "flex", flexWrap: "wrap", gap: 6 }}>
                                {ev.participants.map((p, i) => (
                                    <span key={i} className="badge badgeType">{p}</span>
                                ))}
                            </div>
                        ) : (
                            <div className="muted">—</div>
                        )}
                    </div>

                    <div className="rowBetween">
                        <span className="muted">💰 Prix</span>
                        <span><b>{ev.pricePerTicket}</b> MAD</span>
                    </div>
                </div>

                {isOrganizerOrAdmin && (
                    <>
                        <hr className="hr" />
                        <div className="row" style={{ gap: 10 }}>
                            {!editMode ? (
                                <button className="btn btnPrimary" onClick={startEdit}>✏️ Modifier</button>
                            ) : (
                                <>
                                    <button className="btn btnPrimary" onClick={save} disabled={saving}>
                                        {saving ? "⏳" : "✅"} Enregistrer
                                    </button>
                                    <button className="btn" onClick={() => setEditMode(false)} disabled={saving}>
                                        Annuler
                                    </button>
                                </>
                            )}

                            <button className="btn btnDanger" onClick={del} disabled={deleting}>
                                {deleting ? "Suppression..." : "🗑️ Supprimer"}
                            </button>
                        </div>

                        {editMode && form && (
                            <div style={{ marginTop: 12 }}>
                                <div className="grid2">
                                    <input className="field" name="title" value={form.title} onChange={onChange} placeholder="Titre" />
                                    <select className="field" name="type" value={form.type} onChange={onChange}>
                                        <option value="FOOTBALL">FOOTBALL</option>
                                        <option value="CONCERT">CONCERT</option>
                                        <option value="CONFERENCE">CONFERENCE</option>
                                        <option value="OTHER">OTHER</option>
                                    </select>
                                </div>

                                <div style={{ height: 10 }} />
                                <textarea className="field" name="description" value={form.description} onChange={onChange} rows={3} placeholder="Description" />

                                <div style={{ height: 10 }} />
                                <div className="grid2">
                                    <input className="field" type="datetime-local" name="eventDateTime" value={form.eventDateTime} onChange={onChange} />
                                    <input className="field" name="location" value={form.location} onChange={onChange} placeholder="Lieu" />
                                </div>

                                <div style={{ height: 10 }} />
                                <div className="grid2">
                                    <input className="field" name="organizerName" value={form.organizerName} onChange={onChange} placeholder="Organisateur (FIFA/FRMF...)" />
                                    <input className="field" name="league" value={form.league} onChange={onChange} placeholder="Ligue (Botola/UCL...)" />
                                </div>

                                <div style={{ height: 10 }} />
                                <div className="grid2">
                                    <input className="field" type="number" name="totalTickets" value={form.totalTickets} onChange={onChange} placeholder="Tickets dispo" />
                                    <input className="field" type="number" name="pricePerTicket" value={form.pricePerTicket} onChange={onChange} placeholder="Prix" step="0.01" />
                                </div>

                                <div style={{ height: 10 }} />
                                <input className="field" name="participants" value={form.participants} onChange={onChange} placeholder="Participants (Maroc, Sénégal)" />
                            </div>
                        )}
                    </>
                )}
            </div>

            {isOrganizerOrAdmin && (
                <div className="card" style={{ marginTop: 14 }}>
                    <div className="rowBetween">
                        <h3 className="h3" style={{ margin: 0 }}>📋 Réservations (event)</h3>
                        <span className="badge badgeType">Total tickets réservés: {totalTicketsReserved}</span>
                    </div>

                    <hr className="hr" />

                    {reservations.length === 0 ? (
                        <div className="muted">Aucune réservation pour le moment.</div>
                    ) : (
                        <div style={{ overflowX: "auto" }}>
                            <table className="table">
                                <thead>
                                <tr>
                                    <th>#</th>
                                    <th>Tickets</th>
                                    <th>Status</th>
                                    <th>Date</th>
                                </tr>
                                </thead>
                                <tbody>
                                {reservations.map((r) => (
                                    <tr key={r.id}>
                                        <td>{r.id}</td>
                                        <td><span className="badge badgeOk">{r.numberOfTickets}</span></td>
                                        <td><span className={badgeStatus(r.status)}>{r.status}</span></td>
                                        <td className="muted">{fmtDate(r.createdAt)}</td>
                                    </tr>
                                ))}
                                </tbody>
                            </table>
                        </div>
                    )}
                </div>
            )}
        </div>
    );
}
