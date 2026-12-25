import type { MetadataRoute } from "next";

/** Lets people install Cadence. On iPhone and iPad, notifications need that. */
export default function manifest(): MetadataRoute.Manifest {
  return {
    id: "/",
    name: "Cadence",
    short_name: "Cadence",
    description: "A habit tracker that fits busy days. No streak pressure.",
    start_url: "/today",
    display: "standalone",
    background_color: "#ffffff",
    theme_color: "#ffffff",
    icons: [
      { src: "/icon-192.png", sizes: "192x192", type: "image/png" },
      { src: "/icon-512.png", sizes: "512x512", type: "image/png" },
      {
        src: "/icon-maskable-512.png",
        sizes: "512x512",
        type: "image/png",
        purpose: "maskable",
      },
    ],
  };
}
