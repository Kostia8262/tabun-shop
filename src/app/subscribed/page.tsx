import Link from "next/link";
export const metadata = { title: "Підписка" };
export default function Subscribed() {
  return (
    <div className="container-ws py-20 text-center">
      <h1 className="h2">Дякуємо за підписку</h1>
      <p className="body-m mt-3 text-fg-muted">Раз на місяць — нові вишивки й історії майстринь.</p>
      <Link href="/catalog" className="btn btn-primary mt-8">До каталогу</Link>
    </div>
  );
}
