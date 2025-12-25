import { createContext, useContext, useMemo, useState } from "react";
import { api } from "../api/axios";

const AuthContext = createContext(null);

function normalizeRole(r) {
    if (!r) return "";
    return String(r).toUpperCase().replace(/^ROLE_/, "").trim();
}

export function AuthProvider({ children }) {
    const [token, setToken] = useState(localStorage.getItem("token") || "");
    const [user, setUser] = useState(() => {
        try {
            const raw = localStorage.getItem("user");
            return raw ? JSON.parse(raw) : null;
        } catch {
            return null;
        }
    });

    // ✅ rolesNormalized : ["USER", "ADMIN", "ORGANIZER"]
    const rolesNormalized = useMemo(() => {
        const roles = user?.roles || user?.authorities || [];
        if (!Array.isArray(roles)) return [];
        return roles.map(normalizeRole).filter(Boolean);
    }, [user]);

    // ✅ hasRole accepte "ROLE_ADMIN" ou "ADMIN"
    const hasRole = (role) => {
        const wanted = normalizeRole(role);
        return rolesNormalized.includes(wanted);
    };

    // ✅ Login appelé depuis Login.jsx : login({ username, password, rememberMe })
    const login = async ({ username, password, rememberMe }) => {
        const res = await api.post("/api/auth/login", {
            username,
            password,
            rememberMe: !!rememberMe,
        });

        const jwt = res?.data?.token;
        const apiUsername = res?.data?.username || username;
        const roles = res?.data?.roles || [];

        if (!jwt) throw new Error("Token absent dans la réponse /api/auth/login");

        const userObj = { username: apiUsername, roles };

        setToken(jwt);
        setUser(userObj);

        localStorage.setItem("token", jwt);
        localStorage.setItem("user", JSON.stringify(userObj));

        return userObj;
    };

    const logout = () => {
        setToken("");
        setUser(null);
        localStorage.removeItem("token");
        localStorage.removeItem("user");
    };

    const value = {
        token,
        user,
        me: user, // ✅ IMPORTANT: App.jsx utilise "me"
        roles: rolesNormalized,
        isAuthenticated: !!token || !!localStorage.getItem("token"),
        hasRole,
        login,
        logout,
    };

    return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
    return useContext(AuthContext);
}
