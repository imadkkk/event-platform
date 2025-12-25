import { useMemo, useState } from "react";
import { api } from "../api/axios";

function buildFieldErrors(err) {
    const data = err?.response?.data;
    const msg = data?.message || err.message || "Erreur";
    const fields = data?.fields;
    const extra =
        fields && typeof fields === "object"
            ? " — " + Object.entries(fields).map(([k, v]) => `${k}: ${v}`).join(", ")
            : "";
    return msg + extra;
}

export default function CreateEvent({ onCreated }) {
    const [form, setForm] = useState({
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
    });

    const [toast, setToast] = useState({ type: "", text: "" });
    const [saving, setSaving] = useState(false);

    const totalTicketsNum = useMemo(() => Number(form.totalTickets), [form.totalTickets]);
    const pricePerTicketNum = useMemo(() => Number(form.pricePerTicket), [form.pricePerTicket]);

    const handleChange = (e) => {
        const { name, value } = e.target;
        setForm((p) => ({ ...p, [name]: value }));
    };

    const submit = async (e) => {
        e.preventDefault();
        setToast({ type: "", text: "" });

        if (!form.title.trim()) return setToast({ type: "err", text: "Le titre est obligatoire." });
        if (!form.type.trim()) return setToast({ type: "err", text: "Le type est obligatoire." });
        if (!form.location.trim()) return setToast({ type: "err", text: "Le lieu est obligatoire." });
        if (!form.eventDateTime) return setToast({ type: "err", text: "La date/heure est obligatoire." });

        if (!form.organizerName.trim())
            return setToast({ type: "err", text: "Organisateur (ex: FIFA/FRMF/UEFA) est obligatoire." });

        if (!form.league.trim())
            return setToast({ type: "err", text: "Ligue (ex: Botola Pro / Champions League) est obligatoire." });

        if (!Number.isFinite(totalTicketsNum) || totalTicketsNum <= 0)
            return setToast({ type: "err", text: "Tickets disponibles doit être > 0." });

        if (!Number.isFinite(pricePerTicketNum) || pricePerTicketNum < 0)
            return setToast({ type: "err", text: "Prix par ticket doit être ≥ 0." });

        // ✅ FOOTBALL => 2 équipes exactement (front check)
        if (String(form.type).toUpperCase() === "FOOTBALL") {
            const teams = (form.participants || "")
                .split(",")
                .map((s) => s.trim())
                .filter(Boolean);
            const unique = Array.from(new Set(teams));
            if (unique.length !== 2) {
                return setToast({ type: "err", text: "FOOTBALL doit avoir exactement 2 participants (2 équipes)." });
            }
        }

        try {
            setSaving(true);

            await api.post("/api/events", {
                title: form.title.trim(),
                description: (form.description || "").trim(),
                type: form.type,
                eventDateTime: form.eventDateTime,
                location: form.location.trim(),
                totalTickets: totalTicketsNum,
                pricePerTicket: pricePerTicketNum,
                organizerName: form.organizerName.trim(),
                league: form.league.trim(),
                participants: (form.participants || "")
                    .split(",")
                    .map((s) => s.trim())
                    .filter(Boolean),
            });

            setToast({ type: "ok", text: "Événement créé ✅" });
            setForm({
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
            });
            onCreated && onCreated();
        } catch (err) {
            setToast({ type: "err", text: buildFieldErrors(err) });
        } finally {
            setSaving(false);
        }
    };

    const isFootball = String(form.type).toUpperCase() === "FOOTBALL";

    return (
        <div className="card" style={{ marginTop: 14 }}>
            <h3 className="h3" style={{ marginTop: 0 }}>➕ Créer un événement</h3>

            {toast.text && (
                <div className={`toast ${toast.type === "ok" ? "toastOk" : "toastErr"}`}>
                    {toast.type === "ok" ? "✅ " : "❌ "} {toast.text}
                </div>
            )}

            <form onSubmit={submit}>
                <input
                    className="field"
                    type="text"
                    name="title"
                    placeholder="Titre (ex: Maroc vs Sénégal)"
                    value={form.title}
                    onChange={handleChange}
                    required
                />

                <div style={{ height: 10 }} />

                <textarea
                    className="field"
                    name="description"
                    placeholder="Description (optionnel)"
                    value={form.description}
                    onChange={handleChange}
                    rows={3}
                />

                <div style={{ height: 10 }} />

                <div className="grid2">
                    <select className="field" name="type" value={form.type} onChange={handleChange}>
                        <option value="FOOTBALL">⚽ FOOTBALL</option>
                        <option value="CONCERT">🎵 CONCERT</option>
                        <option value="CONFERENCE">🎤 CONFERENCE</option>
                        <option value="OTHER">✨ OTHER</option>
                    </select>

                    <input
                        className="field"
                        type="datetime-local"
                        name="eventDateTime"
                        value={form.eventDateTime}
                        onChange={handleChange}
                        required
                    />
                </div>

                <div style={{ height: 10 }} />

                <input
                    className="field"
                    type="text"
                    name="location"
                    placeholder="Lieu (ex: Rabat)"
                    value={form.location}
                    onChange={handleChange}
                    required
                />

                <div style={{ height: 10 }} />

                <div className="grid2">
                    <input
                        className="field"
                        type="text"
                        name="organizerName"
                        placeholder="Organisateur (ex: FIFA / FRMF / UEFA)"
                        value={form.organizerName}
                        onChange={handleChange}
                        required
                    />

                    <input
                        className="field"
                        type="text"
                        name="league"
                        placeholder="Ligue (ex: Botola Pro / Champions League)"
                        value={form.league}
                        onChange={handleChange}
                        required
                    />
                </div>

                <div style={{ height: 10 }} />

                <div className="grid2">
                    <input
                        className="field"
                        type="number"
                        name="totalTickets"
                        placeholder="Tickets disponibles (ex: 150)"
                        value={form.totalTickets}
                        onChange={handleChange}
                        min={1}
                        required
                    />

                    <input
                        className="field"
                        type="number"
                        name="pricePerTicket"
                        placeholder="Prix par ticket (ex: 50)"
                        value={form.pricePerTicket}
                        onChange={handleChange}
                        min={0}
                        step="0.01"
                        required
                    />
                </div>

                <div style={{ height: 10 }} />

                <input
                    className="field"
                    type="text"
                    name="participants"
                    placeholder={isFootball ? "Participants (2 équipes): Maroc, Sénégal" : "Participants (ex: Maroc, Sénégal)"}
                    value={form.participants}
                    onChange={handleChange}
                />

                <div className="muted" style={{ marginTop: 8 }}>
                    * totalTickets = tickets disponibles {isFootball ? " — ⚽ FOOTBALL = 2 équipes exact" : ""}
                </div>

                <div style={{ height: 12 }} />

                <button className="btn btnPrimary" type="submit" disabled={saving}>
                    {saving ? (
                        <>
                            <span className="spinner" style={{ marginRight: 8 }} /> Création...
                        </>
                    ) : (
                        "Créer"
                    )}
                </button>
            </form>
        </div>
    );
}
