import { ImageResponse } from "next/og";

export const size = { width: 180, height: 180 };
export const contentType = "image/png";

// Іконка для «На початковий екран» iPhone: монограма T на іржавому тлі (як icon.svg).
export default function AppleIcon() {
  return new ImageResponse(
    (
      <div style={{ width: "100%", height: "100%", display: "flex", alignItems: "center", justifyContent: "center", background: "#974225", color: "#f6f1e9", fontSize: 120, fontWeight: 700, letterSpacing: -4 }}>
        T
      </div>
    ),
    size,
  );
}
