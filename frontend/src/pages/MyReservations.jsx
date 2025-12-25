import { useEffect, useMemo, useState } from "react";
import { api } from "../api/axios";
import { useAuth } from "../auth/AuthContext";

function fmtDate(s) {
    if (!s) return "—";
    const d = new Date(s);
    return isNaN(d.getTime()) ? s : d.toLocaleString();
}

function statusBadge(status) {
    if (status === "CONFIRMED") return "badgeOk";
    if (status === "PENDING") return "badgeWarn";
    if (status === "CANCELLED") return "badgeDanger";
    return "";
}

function statusLabel(status) {
    if (status === "CONFIRMED") return "CONFIRMÉE";
    if (status === "PENDING") return "EN ATTENTE";
    if (status === "CANCELLED") return "ANNULÉE";
    return status || "—";
}

export default function MyReservations() {
    const { hasRole } = useAuth();

    const [rows, setRows] = useState([]);
    const [loading, setLoading] = useState(true);
    const [toast, setToast] = useState({ type: "", text: "" });
    const [payingId, setPayingId] = useState(null);
    const [cancellingId, setCancellingId] = useState(null);

    const isUserOnly = hasRole("USER") && !hasRole("ADMIN") && !hasRole("ORGANIZER");

    const load = async () => {
        setLoading(true);
        setToast({ type: "", text: "" });

        try {
            const res = await api.get("/api/reservations/my");
            setRows(Array.isArray(res.data) ? res.data : []);
        } catch (err) {
            setToast({
                type: "err",
                text: err?.response?.data?.message || err.message || "Erreur",
            });
            setRows([]);
        } finally {
            setLoading(false);
        }
    };

    useEffect(() => {
        load();
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, []);

    const pendingCount = useMemo(() => rows.filter((r) => r.status === "PENDING").length, [rows]);

    // ✅ Backend: POST /api/payments { reservationId }
    const pay = async (reservationId) => {
        setToast({ type: "", text: "" });
        setPayingId(reservationId);

        try {
            const res = await api.post("/api/payments", { reservationId });

            // ✅ Le backend retourne PaymentDto (status SUCCESS/FAILED)
            const ok = (res.data?.status || "").toUpperCase() === "SUCCESS";

            setToast({
                type: ok ? "ok" : "err",
                text: ok ? "Paiement réussi ✅ (réservation confirmée)" : "Paiement échoué ❌",
            });

            await load();
        } catch (err) {
            setToast({
                type: "err",
                text: err?.response?.data?.message || err.message || "Erreur",
            });
        } finally {
            setPayingId(null);
        }
    };

    // ✅ Cancel ONLY before payment (PENDING)
    const cancel = async (reservationId) => {
        setToast({ type: "", text: "" });
        setCancellingId(reservationId);

        try {
            await api.post(`/api/reservations/${reservationId}/cancel`);
            setToast({ type: "ok", text: "Réservation annulée ✅" });
            await load();
        } catch (err) {
            setToast({
                type: "err",
                text: err?.response?.data?.message || err.message || "Erreur",
            });
        } finally {
            setCancellingId(null);
        }
    };

    if (!isUserOnly) {
        return (
            <div style={{ marginTop: 16 }}>
                <div className="toast toastErr">
                    🔒 Cette page est réservée aux <b>utilisateurs (ROLE_USER)</b>.
                </div>
            </div>
        );
    }

    return (
        <div style={{ marginTop: 16 }}>
            <div className="rowBetween">
                <div>
                    <h2 className="h2">Mes réservations</h2>
                    <div className="muted" style={{ marginTop: 4, fontSize: 13 }}>
                        {pendingCount > 0 ? `💳 ${pendingCount} paiement(s) en attente` : "✅ Tout est payé / confirmé"}
                    </div>
                </div>
                <span className="badge badgeType">🎟️ Réservations</span>
            </div>

            {loading && (
                <div className="toast">
                    <span className="spinner" style={{ marginRight: 10 }} /> Chargement...
                </div>
            )}

            {toast.text && (
                <div className={`toast ${toast.type === "ok" ? "toastOk" : "toastErr"}`}>
                    {toast.type === "ok" ? "✅ " : "❌ "} {toast.text}
                </div>
            )}

            {!loading && rows.length === 0 && <div className="toast">Aucune réservation.</div>}

            {!loading && rows.length > 0 && (
                <div className="card" style={{ overflowX: "auto" }}>
                    <table className="table">
                        <thead>
                        <tr>
                            <th>#</th>
                            <th>Événement</th>
                            <th>Tickets</th>
                            <th>Montant</th>
                            <th>Statut</th>
                            <th>Date</th>
                            <th>Action</th>
                        </tr>
                        </thead>

                        <tbody>
                        {rows.map((r) => {
                            const canPay = r.status === "PENDING";
                            const canCancel = r.status === "PENDING"; // ✅ seulement avant paiement

                            return (
                                <tr key={r.id}>
                                    <td>{r.id}</td>
                                    <td>{r.eventTitle || `Event#${r.eventId}`}</td>
                                    <td>
                                        <span className="badge badgeOk">{r.numberOfTickets}</span>
                                    </td>
                                    <td>
                                        <b>{Number(r.amount || 0).toFixed(2)}</b> MAD
                                    </td>
                                    <td>
                                        <span className={`badge ${statusBadge(r.status)}`}>{statusLabel(r.status)}</span>
                                    </td>
                                    <td className="muted">{fmtDate(r.createdAt)}</td>

                                    <td>
                                        <div style={{ display: "flex", gap: 10, alignItems: "center", flexWrap: "wrap" }}>
                                            {canPay && (
                                                <button
                                                    className="btn btnPrimary"
                                                    onClick={() => pay(r.id)}
                                                    disabled={payingId === r.id}
                                                    title="Simuler le paiement"
                                                >
                                                    {payingId === r.id ? (
                                                        <>
                                                            <span className="spinner" style={{ marginRight: 8 }} />
                                                            Paiement...
                                                        </>
                                                    ) : (
                                                        "💳 Payer"
                                                    )}
                                                </button>
                                            )}

                                            {canCancel && (
                                                <button
                                                    className="btn"
                                                    onClick={() => cancel(r.id)}
                                                    disabled={cancellingId === r.id}
                                                    title="Annuler la réservation (avant paiement)"
                                                >
                                                    {cancellingId === r.id ? (
                                                        <>
                                                            <span className="spinner" style={{ marginRight: 8 }} />
                                                            Annulation...
                                                        </>
                                                    ) : (
                                                        "❌ Annuler"
                                                    )}
                                                </button>
                                            )}

                                            {r.status === "CANCELLED" && <span className="badge badgeDanger">Annulée ❌</span>}
                                            {r.status === "CONFIRMED" && <span className="badge badgeOk">Payée ✅</span>}
                                        </div>
                                    </td>
                                </tr>
                            );
                        })}
                        </tbody>
                    </table>
                </div>
            )}
        </div>
    );
}
