
import axios from "axios";

const api = axios.create({
  baseURL: "http://127.0.0.1:8000/api/",
  headers: {
    "Content-Type": "application/json",
  },
});

api.interceptors.request.use((config) => {
  const isPublicRequest =
    config.url?.includes("auth/login/") ||
    config.url?.includes("auth/volunteer/register/") ||
    config.url?.includes("auth/restaurant/register/");

  if (isPublicRequest) {
    delete config.headers.Authorization;
  } else {
    const token = localStorage.getItem("access");

    if (token) {
      config.headers.Authorization = `Bearer ${token}`;
    }
  }

  return config;
});

export default api;
