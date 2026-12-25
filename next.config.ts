import type { NextConfig } from "next";

const isDevelopment = process.env.NODE_ENV === "development";

/**
 * What a page may load, and from where. Scripts and styles in the page itself
 * stay allowed: the alternative, a nonce per request, rules out the prerendered
 * shells that make pages open at once. React escapes what people type.
 */
const contentSecurityPolicy = [
  "default-src 'self'",
  // React needs eval for its error messages while developing.
  `script-src 'self' 'unsafe-inline'${isDevelopment ? " 'unsafe-eval'" : ""}`,
  "style-src 'self' 'unsafe-inline'",
  // Profile pictures come from Google.
  "img-src 'self' https://*.googleusercontent.com",
  // Signing in is a form that leads to Google by way of Supabase.
  `form-action 'self' ${process.env.NEXT_PUBLIC_SUPABASE_URL} https://accounts.google.com`,
  "object-src 'none'",
  "base-uri 'none'",
  "frame-ancestors 'none'",
].join("; ");

const securityHeaders = [
  { key: "Content-Security-Policy", value: contentSecurityPolicy },
  { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
  { key: "X-Content-Type-Options", value: "nosniff" },
  { key: "X-Frame-Options", value: "DENY" },
  {
    key: "Permissions-Policy",
    value: "camera=(), geolocation=(), microphone=(), payment=()",
  },
  // A year of HTTPS only. Browsers ignore it on http://localhost.
  { key: "Strict-Transport-Security", value: "max-age=31536000" },
];

const nextConfig: NextConfig = {
  cacheComponents: true,
  partialPrefetching: true,
  typedRoutes: true,
  poweredByHeader: false,
  // The dev badge sits on top of the mobile navigation.
  devIndicators: false,
  headers: async () => [{ source: "/:path*", headers: securityHeaders }],
  redirects: async () => [
    { source: "/", destination: "/today", permanent: false },
  ],
  turbopack: {
    rules: {
      "*.css": {
        loaders: ["@tailwindcss/turbopack"],
        as: "*.css",
      },
    },
  },
};

export default nextConfig;
