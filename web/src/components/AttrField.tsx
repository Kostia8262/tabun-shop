"use client";
import { useEffect, useState } from "react";
import { getAttribution } from "@/lib/attribution";

// Приховане поле з першим дотиком (utm, referrer, сторінка входу) для звичайних HTML-форм без JS-відправки.
export function AttrField() {
  const [v, setV] = useState("");
  useEffect(() => setV(JSON.stringify(getAttribution())), []);
  return <input type="hidden" name="attr" value={v} />;
}
