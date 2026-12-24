import { ImageResponse } from "next/og";

export const alt = "TABUN — embroidered denim jackets";
export const size = { width: 1200, height: 630 };
export const contentType = "image/png";

// Картинка для прев'ю посилань (Telegram, Viber, Facebook). Лише латиниця: вбудований шрифт next/og без кирилиці.
export default function OgImage() {
  return new ImageResponse(
    (
      <div style={{ width: "100%", height: "100%", display: "flex", flexDirection: "column", justifyContent: "space-between", padding: 72, background: "#f6f1e9", color: "#1f1b16", border: "18px solid #974225" }}>
        <div style={{ display: "flex", fontSize: 30, letterSpacing: 8, color: "#8a5a2b" }}>MADE IN UKRAINE</div>
        <div style={{ display: "flex", flexDirection: "column" }}>
          <div style={{ fontSize: 150, fontWeight: 700, letterSpacing: 18 }}>TABUN</div>
          <div style={{ fontSize: 44, marginTop: 8 }}>Embroidered western denim jackets</div>
        </div>
        <div style={{ display: "flex", fontSize: 30, color: "#6b5f52" }}>Horses · wolves · birds · mountains — S to XXL</div>
      </div>
    ),
    size,
  );
}
