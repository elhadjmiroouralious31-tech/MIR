// Helper: resolve a place image_url stored in the DB to a real asset URL.
// - DB values like "/src/assets/places/place-<id>.jpg" are mapped via Vite glob.
// - Absolute URLs (http/https) are returned as-is (uploaded images, external).
// - Empty/null returns null.

const ASSETS = import.meta.glob("/src/assets/places/*.{jpg,jpeg,png,webp}", {
  eager: true,
  query: "?url",
  import: "default",
}) as Record<string, string>;

export function resolvePlaceImage(url: string | null | undefined): string | null {
  if (!url) return null;
  if (url.startsWith("http://") || url.startsWith("https://")) return url;
  if (url.startsWith("/src/assets/")) {
    return ASSETS[url] ?? null;
  }
  return url;
}
