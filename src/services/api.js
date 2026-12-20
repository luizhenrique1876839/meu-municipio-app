// IMPORTANTE: troque pelo IPv4 do seu computador (ipconfig no Windows).
// Celular e computador precisam estar na mesma rede Wi-Fi.
// Exemplo: http://192.168.0.10:3000
export const API_URL = "http://192.168.0.10:3000";

export async function apiRequest(path, options = {}) {
  const response = await fetch(`${API_URL}${path}`, {
    headers: { "Content-Type": "application/json", ...(options.headers || {}) },
    ...options
  });
  const data = await response.json().catch(() => ({}));
  if (!response.ok) throw new Error(data.erro || "Falha na comunicação com o servidor.");
  return data;
}
