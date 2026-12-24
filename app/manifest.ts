import type { MetadataRoute } from "next";

/** The name and icon used when someone adds the site to their phone's home screen. */
export default function manifest(): MetadataRoute.Manifest {
  return {
    name: "GenCopy",
    short_name: "GenCopy",
    description: "Write marketing copy and make social post images from a short brief.",
    start_url: "/",
    display: "browser",
    background_color: "#edf1f9",
    theme_color: "#edf1f9",
    icons: [
      { src: "/icon-192.png", sizes: "192x192", type: "image/png" },
      { src: "/icon-512.png", sizes: "512x512", type: "image/png" },
    ],
  };
}
