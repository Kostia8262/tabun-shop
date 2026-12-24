import Link from "next/link";
export default function NotFound() {
  return (
    <div className="container-ws flex flex-col items-center py-24 text-center">
      <p className="h1 text-accent">404</p>
      <h1 className="h3 mt-4">Цієї сторінки немає — кінь утік у поле</h1>
      <p className="body-m mt-3 text-fg-muted">Можливо, куртку вже продано або посилання застаріло.</p>
      <div className="mt-8 flex flex-wrap justify-center gap-3">
        <Link href="/catalog" className="btn btn-primary">Перейти в каталог</Link>
        <Link href="/" className="btn btn-secondary">На головну</Link>
      </div>
    </div>
  );
}
