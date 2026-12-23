const apiBaseUrl = (import.meta.env.VITE_API_URL || "/api").replace(/\/+$/, "");

export async function apiRequest(path, options = {}) {
  const { token, headers: suppliedHeaders, ...fetchOptions } = options;
  const headers = new Headers(suppliedHeaders);

  if (token) headers.set("Authorization", `Bearer ${token}`);
  if (fetchOptions.body) headers.set("Content-Type", "application/json");

  const response = await fetch(`${apiBaseUrl}${path}`, { ...fetchOptions, headers });
  if (response.status === 204) return null;

  const data = await response.json();
  if (!response.ok) {
    throw new Error(data.error?.message ?? `Request failed (${response.status}).`);
  }

  return data;
}
