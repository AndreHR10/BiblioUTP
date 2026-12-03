import { createAlova } from "alova";
import ReactHook from "alova/react";
import GlobalFetch from "alova/GlobalFetch";
import { TOKEN_STORAGE_KEY } from "./api.js";

export const alova = createAlova({
  baseURL: import.meta.env.VITE_API_URL || "http://localhost:3000",
  statesHook: ReactHook,
  requestAdapter: GlobalFetch(),
  beforeRequest(method) {
    const token = localStorage.getItem(TOKEN_STORAGE_KEY);
    if (token) {
      method.config.headers = method.config.headers || {};
      method.config.headers.Authorization = `Bearer ${token}`;
    }
  },
  responded: async (response) => {
    if (!response.ok) {
      const body = await response.json().catch(() => ({}));
      throw new Error(body.error || `Error HTTP ${response.status}`);
    }
    return response.json();
  }
});
