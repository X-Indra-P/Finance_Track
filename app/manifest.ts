// app/manifest.ts
import type { MetadataRoute } from "next";

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: "DompetKu — Catat Keuangan Pribadi",
    short_name: "DompetKu",
    description:
      "Aplikasi pencatatan keuangan pribadi, multi-dompet, dan analisis arus kas bulanan.",
    start_url: "/",
    scope: "/",
    display: "standalone",
    orientation: "portrait",
    background_color: "#FAF8F4",
    theme_color: "#111413",
    categories: ["finance", "productivity"],
    icons: [
      {
        src: "/app-icon.svg",
        sizes: "any",
        type: "image/svg+xml",
        purpose: "any",
      },
      {
        src: "/favicon.ico",
        sizes: "48x48",
        type: "image/x-icon",
      },
    ],
    shortcuts: [
      {
        name: "Catat Pengeluaran",
        short_name: "Pengeluaran",
        description: "Buka popup pencatatan pengeluaran baru",
        url: "/?catat=expense",
        icons: [{ src: "/app-icon.svg", sizes: "any", type: "image/svg+xml" }],
      },
      {
        name: "Catat Pemasukan",
        short_name: "Pemasukan",
        description: "Buka popup pencatatan pemasukan baru",
        url: "/?catat=income",
        icons: [{ src: "/app-icon.svg", sizes: "any", type: "image/svg+xml" }],
      },
      {
        name: "Riwayat Transaksi",
        short_name: "Riwayat",
        description: "Lihat riwayat mutasi keuangan",
        url: "/transactions",
        icons: [{ src: "/app-icon.svg", sizes: "any", type: "image/svg+xml" }],
      },
    ],
  };
}
