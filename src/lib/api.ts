export const API_BASE = import.meta.env.VITE_API_URL || "http://localhost:8080";

export const apiFetch = async (endpoint: string, options: RequestInit = {}) => {
  const response = await fetch(`${API_BASE}${endpoint}`, {
    ...options,
    headers: {
      "Content-Type": "application/json",
      ...options.headers,
    },
  });
  if (!response.ok) throw new Error(`API Error: ${response.statusText}`);
  return response.json();
};

export const apiUpload = async (endpoint: string, formData: FormData) => {
  const response = await fetch(`${API_BASE}${endpoint}`, {
    method: "POST",
    body: formData,
    // Note: Don't set Content-Type header when sending FormData
  });
  if (!response.ok) throw new Error(`Upload Error: ${response.statusText}`);
  return response.json();
};
