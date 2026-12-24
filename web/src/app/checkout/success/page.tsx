import Link from "next/link";
import { Icon } from "@/components/Icon";

export const metadata = { title: "Замовлення прийнято" };

export default async function Success({ searchParams }: { searchParams: Promise<{ n?: string }> }) {
  const { n } = await searchParams;
  const number = (n || "").replace(/[^A-Z0-9-]/gi, "").slice(0, 20);
  return (
    <div className="container-ws flex flex-col items-center py-20 text-center">
      <span className="grid h-16 w-16 place-items-center rounded-full bg-success/10 text-success"><Icon name="check" size={32} /></span>
      <h1 className="h2 mt-6">Дякуємо! Замовлення прийнято</h1>
      {number && <p className="body-l mt-3">Номер замовлення: <b>{number}</b></p>}
      <p className="body-m mt-3 max-w-[520px] text-fg-muted">Менеджер зателефонує протягом години в робочий час (10:00–19:00), уточнить розмір і доставку. Після відправки надішлемо номер ТТН.</p>
      <div className="mt-8 flex flex-wrap justify-center gap-3">
        <Link href="/catalog" className="btn btn-primary">Повернутися в каталог</Link>
        <Link href="/" className="btn btn-secondary">На головну</Link>
      </div>
    </div>
  );
}
