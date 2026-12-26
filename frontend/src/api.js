const API_BASE = (import.meta.env.VITE_API_BASE || "http://localhost:8000").replace(
  /\/$/,
  "",
);

async function request(path, options = {}) {
  let response;
  try {
    response = await fetch(`${API_BASE}${path}`, {
      ...options,
      headers: {
        ...(typeof options.body === "string" ? { "Content-Type": "application/json" } : {}),
        ...options.headers,
      },
    });
  } catch {
    throw new Error("The Nisrit API is offline. Start the backend and try again.");
  }

  if (!response.ok) {
    let detail = "";
    try {
      const payload = await response.json();
      detail = typeof payload.detail === "string" ? payload.detail : "";
    } catch {
      // Keep a useful HTTP fallback when the server did not return JSON.
    }
    if (response.status === 429) {
      throw new Error("A short pause will protect your API credits. Please try again in a minute.");
    }
    throw new Error(detail || `Request failed (${response.status}). Please try again.`);
  }
  return response.json();
}

const postJson = (path, body) =>
  request(path, { method: "POST", body: JSON.stringify(body) });

export const getBooks = () => request("/api/books");
export const getHealth = () => request("/health");
export const getBookStatus = (bookId) =>
  request(`/api/status/${encodeURIComponent(bookId)}`);

export const saveChapter = (payload) => postJson("/api/pathana", payload);
export const createBrief = (payload) => postJson("/api/shravana", payload);
export const compareRecall = (payload) => postJson("/api/lekhana", payload);
export const discussTopic = (payload) => postJson("/api/lekhana/discuss", payload);
export const getQuiz = (payload) => postJson("/api/manana", payload);
export const evaluateQuiz = (payload) => postJson("/api/manana/evaluate", payload);

export function uploadChapter(formData) {
  return request("/api/pathana/upload", { method: "POST", body: formData });
}

export function dictateRecall(formData) {
  return request("/api/lekhana/dictate", { method: "POST", body: formData });
}

export function teachBack(formData) {
  return request("/api/pravachana", { method: "POST", body: formData });
}
