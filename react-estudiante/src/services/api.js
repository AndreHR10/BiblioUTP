import axios from "axios";

export const TOKEN_STORAGE_KEY = "biblioutp-estudiante-token";

export const api = axios.create({
  baseURL: import.meta.env.VITE_API_URL || "http://localhost:3000",
  timeout: 10000,
  headers: { "Content-Type": "application/json" }
});

api.interceptors.request.use(
  (config) => {
    const token = localStorage.getItem(TOKEN_STORAGE_KEY);
    if (token) {
      config.headers = config.headers || {};
      config.headers.Authorization = `Bearer ${token}`;
    }
    return config;
  },
  (error) => Promise.reject(error)
);

api.interceptors.response.use(
  (response) => response,
  (error) => {
    const status = error.response?.status;
    const mensajeServidor = error.response?.data?.error;
    const mensajes = {
      400: "La solicitud contiene datos incorrectos.",
      401: "Tu sesión no está autorizada para realizar esta acción.",
      403: "No tienes permisos para realizar esta acción.",
      404: "No se encontró el recurso solicitado.",
      409: "La operación genera un conflicto con los datos actuales.",
      500: "El servidor encontró un problema. Inténtalo más tarde."
    };
    error.userMessage =
      mensajeServidor ||
      mensajes[status] ||
      (error.code === "ECONNABORTED" || !error.response
        ? "No se pudo conectar con la API. Verifica que api-express esté activo."
        : "Ocurrió un error al procesar la solicitud.");
    return Promise.reject(error);
  }
);
