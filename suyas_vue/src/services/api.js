// Production builds require the deployed Express API URL. No silent local fallback.
export const API_URL = (
  import.meta.env.VITE_API_URL ||
  (import.meta.env.DEV ? "http://localhost:5000/api" : "")
).replace(/\/$/, "");
export async function request(path = "", method = "GET", payload) {
  if (!API_URL)
    throw new Error(
      "Set VITE_API_URL to your deployed backend /api URL, then rebuild the frontend.",
    );
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), 20000);
  try {
    const response = await fetch(`${API_URL}${path}`, {
      method,
      signal: controller.signal,
      headers: payload ? { "Content-Type": "application/json" } : {},
      body: payload ? JSON.stringify(payload) : undefined,
    });
    if (response.status === 204) return null;
    const data = await response.json().catch(() => {
      throw new Error(
        "The API returned an invalid response. Check the backend URL.",
      );
    });
    if (!response.ok)
      throw new Error(data.error || `Request failed (${response.status}).`);
    return data;
  } catch (error) {
    if (error.name === "AbortError")
      throw new Error("The API took too long to respond. Please try again.");
    if (error instanceof TypeError)
      throw new Error(
        "Could not reach the API. Check your connection and backend URL.",
      );
    throw error;
  } finally {
    clearTimeout(timeout);
  }
}
