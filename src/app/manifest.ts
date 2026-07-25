import type { MetadataRoute } from "next";

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: "LifeOps — Personal observatory",
    short_name: "LifeOps",
    description:
      "A local-first personal observatory for trackers, honest analytics, and weekly reviews.",
    start_url: "/",
    display: "standalone",
    background_color: "#efede6",
    theme_color: "#17201d",
    icons: [
      {
        src: "/lifeops-icon.svg",
        sizes: "any",
        type: "image/svg+xml",
        purpose: "any",
      },
      {
        src: "/lifeops-icon-maskable.svg",
        sizes: "any",
        type: "image/svg+xml",
        purpose: "maskable",
      },
    ],
  };
}
