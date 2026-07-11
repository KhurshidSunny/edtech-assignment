const CLIENT_ID_KEY = "docsync:clientId";

export function getClientId(): string {
  if (typeof window === "undefined") {
    return "";
  }

  const existing = localStorage.getItem(CLIENT_ID_KEY);

  if (existing) {
    return existing;
  }

  const clientId = crypto.randomUUID();
  localStorage.setItem(CLIENT_ID_KEY, clientId);
  return clientId;
}
