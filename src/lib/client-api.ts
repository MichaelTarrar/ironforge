/** Calls the app's API. The signed-in session travels in an HTTP-only cookie. */
export async function api<T>(path: string, init?: RequestInit): Promise<T> {
  const response = await fetch(path, { ...init, headers: { "Content-Type": "application/json", ...init?.headers } });
  const data = await response.json().catch(() => ({}));
  if (!response.ok) {
    const issues = Array.isArray(data.issues) ? data.issues.map((issue: { message?: string }) => issue.message).filter(Boolean).join(", ") : "";
    throw new Error(issues || data.error || "Request failed");
  }
  return data as T;
}
