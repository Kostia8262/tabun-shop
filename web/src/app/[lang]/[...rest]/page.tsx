import { notFound } from "next/navigation";

// Невідома адреса всередині мови — сторінка «не знайдено» у макеті вітрини.
export default function Rest() {
  notFound();
}
