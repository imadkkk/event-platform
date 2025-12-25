import { Navigate } from "react-router-dom";
import { useAuth } from "./AuthContext";

export default function ProtectedRoute({ children, roles, redirectTo = "/events" }) {
    const { me, token } = useAuth();

    // ✅ si token absent => pas connecté
    const hasToken = !!token || !!localStorage.getItem("token");

    if (!hasToken) return <Navigate to="/login" replace />;

    // ✅ si token OK mais me pas encore hydraté, on laisse passer (évite loop login)
    // Optionnel: tu peux afficher un petit loader, mais surtout ne pas rediriger.
    if (!me) {
        return <p style={{ padding: 20 }}>Chargement...</p>;
    }

    // ✅ check roles si demandé (ADMIN page etc.)
    if (roles && roles.length > 0) {
        const userRoles = Array.isArray(me.roles) ? me.roles : [];
        const ok = roles.some((r) => userRoles.includes(r));
        if (!ok) {
            return (
                <div style={{ padding: 16 }}>
                    <div className="toast toastErr">
                        ❌ <b>403 - Forbidden</b>
                        <div className="muted" style={{ marginTop: 6 }}>
                            Accès refusé pour ton rôle.
                        </div>
                    </div>
                </div>
            );
            // ou: return <Navigate to={redirectTo} replace />;
        }
    }

    return children;
}
