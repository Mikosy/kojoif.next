import type { MetadataRoute } from "next";

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: "kojoif",
    short_name: "kojoif",
    description: "Run your rental properties after the listing.",
    start_url: "/start",
    scope: "/",
    display: "standalone",
    background_color: "#eef3f0",
    theme_color: "#17575c",
    icons: [
      { src: "/icons/icon-192.png", sizes: "192x192", type: "image/png", purpose: "any" },
      { src: "/icons/icon-512.png", sizes: "512x512", type: "image/png", purpose: "any" },
      { src: "/icons/maskable-512.png", sizes: "512x512", type: "image/png", purpose: "maskable" },
    ],
  };
}