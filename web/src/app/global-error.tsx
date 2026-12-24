"use client";

// Останній рубіж: впав сам макет. Свій <html>, без шрифтів і стилів сайту — тому стилі вбудовані.
export default function GlobalError({ reset }: { error: Error; reset: () => void }) {
  const en = typeof location !== "undefined" && /^\/en(\/|$)/.test(location.pathname);
  return (
    <html lang={en ? "en" : "uk"}>
      <body style={{ margin: 0, minHeight: "100vh", display: "grid", placeItems: "center", background: "#f4efe6", color: "#1f1b16", fontFamily: "system-ui, sans-serif", textAlign: "center", padding: 24 }}>
        <div>
          <p style={{ letterSpacing: 6, color: "#24382c" }}>TABUN</p>
          <h1 style={{ fontSize: 28 }}>{en ? "Something went wrong" : "Щось пішло не так"}</h1>
          <p>{en ? "Please reload the page in a minute." : "Оновіть сторінку за хвилину."}</p>
          <button onClick={reset} style={{ marginTop: 16, padding: "12px 24px", background: "#24382c", color: "#f4efe6", border: 0, borderRadius: 8, fontSize: 16, cursor: "pointer" }}>
            {en ? "Try again" : "Спробувати ще раз"}
          </button>
        </div>
      </body>
    </html>
  );
}
