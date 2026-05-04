export function token() {
  if (typeof window === "undefined") return "";
  return localStorage.getItem("ironforge_token") ?? "";
}

export async function api<T>(path: string, init?: RequestInit): Promise<T> {
  const response = await fetch(path, {
    ...init,
    headers: {
      "Content-Type": "application/json",
      ...(token() ? { Authorization: `Bearer ${token()}` } : {}),
      ...(init?.headers ?? {}),
    },
  });
  const data = await response.json().catch(() => ({}));
  if (!response.ok) {
    const issueMessage = Array.isArray(data.issues)
      ? data.issues.map((issue: { message?: string }) => issue.message).filter(Boolean).join(", ")
      : "";
    throw new Error(issueMessage || data.error || "Request failed");
  }
  return data as T;
}
