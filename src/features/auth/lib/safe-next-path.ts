const DEFAULT_PATH = "/today";

/**
 * Where to go after signing in. The value comes from the address bar, so only
 * paths inside this app are accepted; anything else would let a crafted link
 * send people to another site.
 */
export function safeNextPath(value: unknown) {
  if (typeof value !== "string" || !value.startsWith("/")) return DEFAULT_PATH;

  const base = "http://app.invalid";
  const url = URL.parse(value, base);
  if (!url || url.origin !== base) return DEFAULT_PATH;
  if (url.pathname === "/" || url.pathname.startsWith("/login")) {
    return DEFAULT_PATH;
  }

  // Built from the parsed parts, so what is checked is what is used.
  const path = `${url.pathname}${url.search}`;
  return path.startsWith("//") ? DEFAULT_PATH : path;
}
