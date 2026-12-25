import type { NextConfig } from "next";

const isDevelopment = process.env.NODE_ENV === "development";
const { AMPLIFY_BACKEND_URL, AMPLIFY_BACKEND_PUBLISHABLE_KEY } = process.env;

const contentSecurityPolicy = [
  "default-src 'self'",
  `script-src 'self' 'unsafe-inline'${isDevelopment ? " 'unsafe-eval'" : ""}`,
  "style-src 'self' 'unsafe-inline'",
  "img-src 'self' https://*.googleusercontent.com",
  // The browser finishes the sign-in with the backend itself.
  `connect-src 'self' ${AMPLIFY_BACKEND_URL}`,
  "form-action 'self'",
  "object-src 'none'",
  "base-uri 'none'",
  "frame-ancestors 'none'",
].join("; ");

const nextConfig: NextConfig = {
  // Compared in the trial, because Amplify does not serve prerendered shells.
  cacheComponents: process.env.CACHE_COMPONENTS === "on",
  poweredByHeader: false,
  agentRules: false,
  devIndicators: false,
  // The trial sits inside another project, whose packages must stay out of it.
  outputFileTracingRoot: import.meta.dirname,
  turbopack: { root: import.meta.dirname },
  // The browser only gets these two if the build puts them in. Neither is a secret.
  env: { AMPLIFY_BACKEND_URL, AMPLIFY_BACKEND_PUBLISHABLE_KEY },
  headers: async () => [
    {
      source: "/:path*",
      headers: [
        { key: "Content-Security-Policy", value: contentSecurityPolicy },
      ],
    },
  ],
};

export default nextConfig;
