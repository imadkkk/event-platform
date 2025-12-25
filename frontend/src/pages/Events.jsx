import { useEffect, useMemo, useState } from "react";
import { Link } from "react-router-dom";
import { api } from "../api/axios";
import { useAuth } from "../auth/AuthContext";
import CreateEvent from "./CreateEvent";

function fmtDate(s) {
    if (!s) return "—";
    const d = new Date(s);
    return isNaN(d.getTime()) ? s : d.toLocaleString();
}

function typeBadge(type) {
    const t = (type || "").toUpperCase();
    if (t.includes("CONCERT")) return "🎵 Concert";
    if (t.includes("FOOTBALL")) return "⚽ Football";
    if (t.includes("CONFERENCE")) return "🎤 Conférence";
    return "✨ Autre";
}

function showError(err, prefix) {
    const data = err?.response?.data;
    const msg = data?.message || err.message || "Erreur";
    return `${prefix}: ${msg}`;
}

function toDatetimeLocalValue(s) {
    if (!s) return "";
    const d = new Date(s);
    if (isNaN(d.getTime())) return String(s).slice(0, 16);
    const pad = (n) => String(n).padStart(2, "0");
    const yyyy = d.getFullYear();
    const mm = pad(d.getMonth() + 1);
    const dd = pad(d.getDate());
    const hh = pad(d.getHours());
    const mi = pad(d.getMinutes());
    return `${yyyy}-${mm}-${dd}T${hh}:${mi}`;
}

export default function Events() {
    const auth = useAuth();
    const hasRole = auth.hasRole;
    const me = auth.me || auth.user;
    const myUsername = me?.username || "";

    const [events, setEvents] = useState([]);
    const [loading, setLoading] = useState(true);
    const [toast, setToast] = useState({ type: "", text: "" });

    // tickets selection per event
    const [ticketsMap, setTicketsMap] = useState({});
    const [reservingId, setReservingId] = useState(null);

    // CRUD UI
    const [editingId, setEditingId] = useState(null);
    const [editForm, setEditForm] = useState({
        title: "",
        description: "",
        type: "FOOTBALL",
        eventDateTime: "",
        location: "",
        totalTickets: "",
        pricePerTicket: "",
        organizerName: "",
        league: "",
        participants: "",
        organizerId: "", // ADMIN only (optionnel)
    });
    const [savingEdit, setSavingEdit] = useState(false);
    const [deletingId, setDeletingId] = useState(null);

    const isAdmin = hasRole("ADMIN") || hasRole("ROLE_ADMIN");
    const isOrganizer = hasRole("ORGANIZER") || hasRole("ROLE_ORGANIZER");
    const canCreate = isOrganizer || isAdmin;
    const canReserve = hasRole("USER") && !isAdmin && !isOrganizer;

    const loadEvents = async () => {
        setLoading(true);
        setToast({ type: "", text: "" });

        try {
            const res = await api.get("/api/events");
            const data = Array.isArray(res.data) ? res.data : [];
            setEvents(data);

            const init = {};
            data.forEach((e) => (init[e.id] = 1));
            setTicketsMap((prev) => ({ ...init, ...prev }));
        } catch (err) {
            setToast({ type: "err", text: showError(err, "Impossible de charger les événements") });
            setEvents([]);
        } finally {
            setLoading(false);
        }
    };

    useEffect(() => {
        loadEvents();
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, []);

    const reserve = async (eventId) => {
        if (!canReserve) return;
        setToast({ type: "", text: "" });
        setReservingId(eventId);

        try {
            const n = Number(ticketsMap[eventId] || 1);
            await api.post("/api/reservations", { eventId, numberOfTickets: n });
            setToast({ type: "ok", text: "Réservation créée ✅ (puis payer dans Mes Réservations)" });
            await loadEvents();
        } catch (err) {
            setToast({ type: "err", text: showError(err, "Réservation impossible") });
        } finally {
            setReservingId(null);
        }
    };

    const canManageEvent = useMemo(() => {
        if (!canCreate) return () => false;
        return (ev) => {
            if (isAdmin) return true;
            // ✅ Organizer peut maintenant tout supprimer
            if (isOrganizer) return true;
            return false;
        };
    }, [canCreate, isAdmin, isOrganizer, myUsername]);

    const openEdit = (ev) => {
        setEditingId(ev.id);
        setEditForm({
            title: ev.title || "",
            description: ev.description || "",
            type: ev.type || "FOOTBALL",
            eventDateTime: toDatetimeLocalValue(ev.eventDateTime),
            location: ev.location || "",
            totalTickets: String(ev.totalTickets ?? ""),
            pricePerTicket: String(ev.pricePerTicket ?? ""),
            organizerName: ev.organizerName || "",
            league: ev.league || "",
            participants: Array.isArray(ev.participants) ? ev.participants.join(", ") : "",
            organizerId: ev.organizerId ? String(ev.organizerId) : "",
        });
        setToast({ type: "", text: "" });
    };

    const closeEdit = () => {
        setEditingId(null);
        setSavingEdit(false);
    };

    const saveEdit = async (e) => {
        e.preventDefault();
        if (!editingId) return;

        // ✅ petits checks front (backend fait déjà la validation)
        if (!editForm.title.trim()) return setToast({ type: "err", text: "Titre obligatoire." });
        if (!editForm.location.trim()) return setToast({ type: "err", text: "Lieu obligatoire." });
        if (!editForm.eventDateTime) return setToast({ type: "err", text: "Date/heure obligatoire." });
        if (!editForm.organizerName.trim()) return setToast({ type: "err", text: "Organisateur (FIFA/FRMF/UEFA) obligatoire." });
        if (!editForm.league.trim()) return setToast({ type: "err", text: "Ligue obligatoire." });

        setToast({ type: "", text: "" });
        setSavingEdit(true);

        try {
            await api.put(`/api/events/${editingId}`, {
                id: editingId,
                title: editForm.title.trim(),
                description: (editForm.description || "").trim(),
                type: editForm.type,
                eventDateTime: editForm.eventDateTime,
                location: editForm.location.trim(),
                totalTickets: Number(editForm.totalTickets),
                pricePerTicket: Number(editForm.pricePerTicket),
                organizerName: editForm.organizerName.trim(),
                league: editForm.league.trim(),
                participants: (editForm.participants || "")
                    .split(",")
                    .map((s) => s.trim())
                    .filter(Boolean),
                organizerId: isAdmin && editForm.organizerId ? Number(editForm.organizerId) : undefined,
            });

            setToast({ type: "ok", text: "Événement modifié ✅" });
            closeEdit();
            await loadEvents();
        } catch (err) {
            setToast({ type: "err", text: showError(err, "Modification impossible") });
            setSavingEdit(false);
        }
    };

    const deleteEvent = async (id) => {
        if (!window.confirm("Supprimer cet événement ?")) return;

        setToast({ type: "", text: "" });
        setDeletingId(id);

        try {
            await api.delete(`/api/events/${id}`);
            setToast({ type: "ok", text: "Événement supprimé ✅" });
            await loadEvents();
        } catch (err) {
            setToast({ type: "err", text: showError(err, "Suppression impossible") });
        } finally {
            setDeletingId(null);
        }
    };

    return (
        <div style={{ marginTop: 16 }}>
            <div className="rowBetween">
                <div>
                    <h2 className="h2">Événements</h2>
                    <div className="muted" style={{ marginTop: 4, fontSize: 13 }}>
                        {canReserve
                            ? "🎟️ Réserve jusqu’à 4 tickets par événement"
                            : canCreate
                                ? "🛠️ Tu peux créer / modifier / supprimer tes événements"
                                : "🔎 Consulte les événements"}
                    </div>
                </div>
                <span className="badge badgeType">📅 Events</span>
            </div>

            {canCreate && <CreateEvent onCreated={loadEvents} />}

            {toast.text && (
                <div className={`toast ${toast.type === "ok" ? "toastOk" : "toastErr"}`}>
                    {toast.type === "ok" ? "✅ " : "❌ "} {toast.text}
                </div>
            )}

            {loading && (
                <div className="toast">
                    <span className="spinner" style={{ marginRight: 10 }} /> Chargement...
                </div>
            )}

            {!loading && events.length === 0 && <div className="toast">Aucun événement pour le moment.</div>}

            <div className="grid">
                {events.map((ev) => (
                    <div className="card card-event" key={ev.id}>
                        <div className={`event-banner banner-${(ev.type || 'OTHER').toLowerCase()}`} />

                        <div className="event-body">
                            <div className="event-header">
                                <div>
                                    <h3 className="event-title">{ev.title}</h3>
                                    <span className="badge badgeType" style={{ marginTop: 8 }}>{typeBadge(ev.type)}</span>
                                </div>
                                <Link className="pill" to={`/events/${ev.id}`} style={{ fontSize: '0.8rem', padding: '6px 12px' }}>Details</Link>
                            </div>

                            <p className="muted" style={{ fontSize: '0.9rem', lineHeight: '1.5', minHeight: '3em' }}>
                                {ev.description
                                    ? ev.description.slice(0, 90) + (ev.description.length > 90 ? "..." : "")
                                    : "No description available."}
                            </p>

                            <div className="event-meta-grid">
                                <div className="meta-item">
                                    <span className="meta-label">Date & Time</span>
                                    <span className="meta-value">{fmtDate(ev.eventDateTime)}</span>
                                </div>
                                <div className="meta-item">
                                    <span className="meta-label">Location</span>
                                    <span className="meta-value">{ev.location || "Online"}</span>
                                </div>
                                <div className="meta-item">
                                    <span className="meta-label">Organizer</span>
                                    <span className="meta-value">{ev.organizerName || "Unknown"}</span>
                                </div>
                                <div className="meta-item">
                                    <span className="meta-label">Availability</span>
                                    <span className="meta-value" style={{ color: ev.totalTickets > 0 ? "var(--success)" : "var(--error)" }}>
                                        {ev.totalTickets} tickets left
                                    </span>
                                </div>
                            </div>

                            <div className="event-footer">
                                <span className="price-tag">{ev.pricePerTicket} MAD</span>

                                {canReserve && (
                                    <div style={{ display: 'flex', gap: 8 }}>
                                        <input
                                            className="field"
                                            type="number"
                                            min={1}
                                            max={4}
                                            value={ticketsMap[ev.id] ?? 1}
                                            onChange={(e) => setTicketsMap((prev) => ({ ...prev, [ev.id]: e.target.value }))}
                                            style={{ width: 60, padding: '6px', margin: 0, textAlign: 'center' }}
                                        />
                                        <button
                                            className="btn btnPrimary"
                                            onClick={() => reserve(ev.id)}
                                            disabled={reservingId === ev.id}
                                            style={{ padding: '8px 16px', fontSize: '0.9rem' }}
                                        >
                                            {reservingId === ev.id ? "..." : "Reserve"}
                                        </button>
                                    </div>
                                )}
                            </div>
                        </div>

                        {canCreate && canManageEvent(ev) && (
                            <>
                                <hr className="hr" />
                                <div className="row" style={{ gap: 10 }}>
                                    <button className="btn" onClick={() => openEdit(ev)}>✏️ Modifier</button>
                                    <button
                                        className="btn btnDanger"
                                        onClick={() => deleteEvent(ev.id)}
                                        disabled={deletingId === ev.id}
                                    >
                                        {deletingId === ev.id ? "Suppression..." : "🗑️ Supprimer"}
                                    </button>
                                </div>

                                {editingId === ev.id && (
                                    <form onSubmit={saveEdit} style={{ marginTop: 12 }}>
                                        <div className="toast">
                                            <b>Modifier l’événement #{ev.id}</b>
                                            <button type="button" className="btn" style={{ marginLeft: 10 }} onClick={closeEdit}>
                                                Fermer
                                            </button>
                                        </div>

                                        <input
                                            className="field"
                                            name="title"
                                            value={editForm.title}
                                            onChange={(e) => setEditForm((p) => ({ ...p, title: e.target.value }))}
                                        />

                                        <div style={{ height: 8 }} />

                                        <textarea
                                            className="field"
                                            rows={3}
                                            name="description"
                                            value={editForm.description}
                                            onChange={(e) => setEditForm((p) => ({ ...p, description: e.target.value }))}
                                        />

                                        <div style={{ height: 8 }} />

                                        <div className="grid2">
                                            <select
                                                className="field"
                                                name="type"
                                                value={editForm.type}
                                                onChange={(e) => setEditForm((p) => ({ ...p, type: e.target.value }))}
                                            >
                                                <option value="FOOTBALL">⚽ FOOTBALL</option>
                                                <option value="CONCERT">🎵 CONCERT</option>
                                                <option value="CONFERENCE">🎤 CONFERENCE</option>
                                                <option value="OTHER">✨ OTHER</option>
                                            </select>

                                            <input
                                                className="field"
                                                type="datetime-local"
                                                name="eventDateTime"
                                                value={editForm.eventDateTime}
                                                onChange={(e) => setEditForm((p) => ({ ...p, eventDateTime: e.target.value }))}
                                            />
                                        </div>

                                        <div style={{ height: 8 }} />

                                        <input
                                            className="field"
                                            name="location"
                                            value={editForm.location}
                                            onChange={(e) => setEditForm((p) => ({ ...p, location: e.target.value }))}
                                        />

                                        <div style={{ height: 8 }} />

                                        {/* ✅ organizerName + league (texte obligatoire) */}
                                        <div className="grid2">
                                            <input
                                                className="field"
                                                name="organizerName"
                                                placeholder="Organisateur (ex: FIFA / FRMF / UEFA)"
                                                value={editForm.organizerName}
                                                onChange={(e) => setEditForm((p) => ({ ...p, organizerName: e.target.value }))}
                                            />
                                            <input
                                                className="field"
                                                name="league"
                                                placeholder="Ligue (ex: Botola Pro / Champions League)"
                                                value={editForm.league}
                                                onChange={(e) => setEditForm((p) => ({ ...p, league: e.target.value }))}
                                            />
                                        </div>

                                        <div style={{ height: 8 }} />

                                        <div className="grid2">
                                            <input
                                                className="field"
                                                type="number"
                                                min={1}
                                                name="totalTickets"
                                                value={editForm.totalTickets}
                                                onChange={(e) => setEditForm((p) => ({ ...p, totalTickets: e.target.value }))}
                                            />
                                            <input
                                                className="field"
                                                type="number"
                                                min={0}
                                                step="0.01"
                                                name="pricePerTicket"
                                                value={editForm.pricePerTicket}
                                                onChange={(e) => setEditForm((p) => ({ ...p, pricePerTicket: e.target.value }))}
                                            />
                                        </div>

                                        <div style={{ height: 8 }} />

                                        <input
                                            className="field"
                                            name="participants"
                                            value={editForm.participants}
                                            placeholder="Participants: Maroc, Sénégal"
                                            onChange={(e) => setEditForm((p) => ({ ...p, participants: e.target.value }))}
                                        />

                                        {isAdmin && (
                                            <>
                                                <div style={{ height: 8 }} />
                                                <input
                                                    className="field"
                                                    type="number"
                                                    min={1}
                                                    name="organizerId"
                                                    value={editForm.organizerId}
                                                    placeholder="(ADMIN) Organizer ID (optionnel)"
                                                    onChange={(e) => setEditForm((p) => ({ ...p, organizerId: e.target.value }))}
                                                />
                                            </>
                                        )}

                                        <div style={{ height: 10 }} />

                                        <button className="btn btnPrimary" disabled={savingEdit}>
                                            {savingEdit ? "Sauvegarde..." : "💾 Sauvegarder"}
                                        </button>
                                    </form>
                                )}
                            </>
                        )}
                    </div>
                ))}
            </div>
        </div>
    );
}
