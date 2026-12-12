import type { MetadataRoute } from "next";

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: "Billora — Your financial world, organized",
    short_name: "Billora",
    description: "Securely organize financial documents, transactions, projects and reports.",
    start_url: "/dashboard",
    scope: "/",
    display: "standalone",
    background_color: "#f6f8f5",
    theme_color: "#285b43",
    icons: [{ src: "/billora-icon.svg", sizes: "any", type: "image/svg+xml", purpose: "any" }],
  };
}
