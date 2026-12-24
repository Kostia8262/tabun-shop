"use client";

import { useEffect, useState } from "react";

// Системні сповіщення браузера, поки вкладка адмінки відкрита (навіть у фоні).
export function BrowserNotify() {
  const [perm, setPerm] = useState<NotificationPermission | "unsupported" | null>(null);
  useEffect(() => setPerm("Notification" in window ? Notification.permission : "unsupported"), []);
  if (!perm || perm === "unsupported" || perm === "granted") return null;
  return (
    <div className="mb-4 flex flex-wrap items-center justify-between gap-3 rounded-m bg-primary-soft p-4">
      <p className="body-s">{perm === "denied" ? "Сповіщення браузера заблоковано — увімкніть їх у налаштуваннях сайту." : "Показувати нові замовлення сповіщенням браузера, навіть коли вкладка у фоні?"}</p>
      {perm === "default" && <button className="btn btn-primary btn-s" onClick={() => Notification.requestPermission().then(setPerm)}>Увімкнути</button>}
    </div>
  );
}
