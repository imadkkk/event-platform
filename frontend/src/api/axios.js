import axios from "axios";

// Priorité : VITE_API_URL si défini
// Sinon : même host que le navigateur + port backend (8080)
const FALLBACK_API_URL = `http://${window.location.hostname}:8080`;
const API_URL = ((import.meta.env.VITE_API_URL || "").trim() || FALLBACK_API_URL).replace(/\/+$/, "");

export const api = axios.create({
    baseURL: API_URL,
    timeout: 15000,
    headers: { "Content-Type": "application/json" },
});

api.interceptors.request.use((config) => {
    const token = localStorage.getItem("token");
    if (token) config.headers.Authorization = `Bearer ${token}`;
    return config;
});

api.interceptors.response.use(
    (res) => {
        const ct = res.headers?.["content-type"] || "";
        if (ct.includes("text/html")) {
            throw new Error(`Réponse HTML reçue depuis ${res.config?.url}. Vérifie baseURL=${API_URL}`);
        }
        return res;
    },
    (err) => {
        console.error("API ERROR:", {
            baseURL: API_URL,
            url: err.config?.url,
            status: err.response?.status,
            data: err.response?.data,
            message: err.message,
        });
        return Promise.reject(err);
    }
);
