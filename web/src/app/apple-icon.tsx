import { ImageResponse } from "next/og";

export const size = { width: 180, height: 180 };
export const contentType = "image/png";

// Іконка для «На початковий екран» iPhone: кінь «хрестиком» на теракотовому тлі (як icon.svg і логотип).
const HORSE = "M11.08 0.08h.84v.84h-.84zM12.08 0.08h.84v.84h-.84zM10.08 1.08h.84v.84h-.84zM11.08 1.08h.84v.84h-.84zM12.08 1.08h.84v.84h-.84zM13.08 1.08h.84v.84h-.84zM9.08 2.08h.84v.84h-.84zM10.08 2.08h.84v.84h-.84zM11.08 2.08h.84v.84h-.84zM13.08 2.08h.84v.84h-.84zM14.08 2.08h.84v.84h-.84zM8.08 3.08h.84v.84h-.84zM9.08 3.08h.84v.84h-.84zM10.08 3.08h.84v.84h-.84zM14.08 3.08h.84v.84h-.84zM0.08 4.08h.84v.84h-.84zM1.08 4.08h.84v.84h-.84zM7.08 4.08h.84v.84h-.84zM8.08 4.08h.84v.84h-.84zM9.08 4.08h.84v.84h-.84zM10.08 4.08h.84v.84h-.84zM1.08 5.08h.84v.84h-.84zM2.08 5.08h.84v.84h-.84zM3.08 5.08h.84v.84h-.84zM4.08 5.08h.84v.84h-.84zM5.08 5.08h.84v.84h-.84zM6.08 5.08h.84v.84h-.84zM7.08 5.08h.84v.84h-.84zM8.08 5.08h.84v.84h-.84zM9.08 5.08h.84v.84h-.84zM10.08 5.08h.84v.84h-.84zM2.08 6.08h.84v.84h-.84zM3.08 6.08h.84v.84h-.84zM4.08 6.08h.84v.84h-.84zM5.08 6.08h.84v.84h-.84zM6.08 6.08h.84v.84h-.84zM7.08 6.08h.84v.84h-.84zM8.08 6.08h.84v.84h-.84zM9.08 6.08h.84v.84h-.84zM10.08 6.08h.84v.84h-.84zM2.08 7.08h.84v.84h-.84zM3.08 7.08h.84v.84h-.84zM4.08 7.08h.84v.84h-.84zM5.08 7.08h.84v.84h-.84zM6.08 7.08h.84v.84h-.84zM7.08 7.08h.84v.84h-.84zM8.08 7.08h.84v.84h-.84zM9.08 7.08h.84v.84h-.84zM10.08 7.08h.84v.84h-.84zM2.08 8.08h.84v.84h-.84zM3.08 8.08h.84v.84h-.84zM9.08 8.08h.84v.84h-.84zM10.08 8.08h.84v.84h-.84zM2.08 9.08h.84v.84h-.84zM3.08 9.08h.84v.84h-.84zM9.08 9.08h.84v.84h-.84zM10.08 9.08h.84v.84h-.84zM1.08 10.08h.84v.84h-.84zM4.08 10.08h.84v.84h-.84zM8.08 10.08h.84v.84h-.84zM11.08 10.08h.84v.84h-.84z";
export default function AppleIcon() {
  return new ImageResponse(
    (
      <div style={{ width: "100%", height: "100%", display: "flex", alignItems: "center", justifyContent: "center", background: "#974225" }}>
        <svg width="132" height="97" viewBox="0 0 15 11"><path d={HORSE} fill="#f6f1e9" /></svg>
      </div>
    ),
    size,
  );
}
