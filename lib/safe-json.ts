const MALFORMED_STORAGE_KEYS = [
  "panier",
  "cart",
  "commande",
  "aurelia_cart_v1",
];

export function safeJsonParse<T>(value: string | null | undefined, fallback: T): T {
  try {
    if (!value) return fallback;
    return JSON.parse(value) as T;
  } catch {
    if (typeof window !== "undefined") {
      for (const key of MALFORMED_STORAGE_KEYS) {
        localStorage.removeItem(key);
      }
    }
    return fallback;
  }
}
