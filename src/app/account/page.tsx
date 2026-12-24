import Link from "next/link";
export const metadata = { title: "Кабінет" };
export default function Account() {
  return (
    <div className="container-ws flex flex-col items-center py-20 text-center">
      <h1 className="h2">Кабінет покупця</h1>
      <p className="body-m mt-3 max-w-[520px] text-fg-muted">Вхід і історія замовлень зʼявляться після запуску магазину. Поки що кожне замовлення підтверджує менеджер телефоном, а номер ТТН приходить у SMS.</p>
      <div className="mt-8 flex flex-wrap justify-center gap-3">
        <Link href="/favorites" className="btn btn-primary">Моє обране</Link>
        <Link href="/contacts" className="btn btn-secondary">Звʼязатися з нами</Link>
      </div>
    </div>
  );
}
