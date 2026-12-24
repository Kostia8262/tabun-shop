import type { MetadataRoute } from "next";

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: "TABUN — джинсові куртки з вишивкою",
    short_name: "TABUN",
    description: "Джинсові куртки з машинною вишивкою гладдю. Готові моделі S–XXL і вишивка на замовлення.",
    start_url: "/",
    display: "browser",
    background_color: "#f6f1e9",
    theme_color: "#f4efe6",
    icons: [
      { src: "/icon.svg", type: "image/svg+xml", sizes: "any" },
      { src: "/apple-icon", type: "image/png", sizes: "180x180" },
    ],
  };
}
