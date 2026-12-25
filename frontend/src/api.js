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
        "Content-Type": "application/json",
        ...options.headers,
      },
    });
  } catch {
    throw new Error(
      "Nisrit can’t reach the backend. Check that the API is running on localhost:8000.",
    );
  }

  if (!response.ok) {
    let detail = "";
    try {
      const body = await response.json();
      detail = typeof body.detail === "string" ? body.detail : "";
    } catch {
      // The response body may be empty or non-JSON.
    }

    if (response.status === 429) {
      throw new Error("We’re taking a brief pause to protect API credits. Try again in a minute.");
    }
    if (response.status === 400 && detail) {
      throw new Error(detail);
    }
    throw new Error(detail || "Something went wrong. Please try again.");
  }

  return response.json();
}

export function getStatus() {
  return request("/api/status");
}

export function saveChapter(payload) {
  return request("/api/pathana", {
    method: "POST",
    body: JSON.stringify(payload),
  });
}

export function createBrief(payload) {
  return request("/api/shravana", {
    method: "POST",
    body: JSON.stringify(payload),
  });
}

export function compareRecall(payload) {
  return request("/api/lekhana", {
    method: "POST",
    body: JSON.stringify(payload),
  });
}

export function getMananaStatus() {
  return request("/api/manana", { method: "POST" });
}

export function getPravachanaStatus() {
  return request("/api/pravachana", { method: "POST" });
}
