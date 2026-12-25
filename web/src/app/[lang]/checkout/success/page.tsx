import Link from "next/link";
import type { Metadata } from "next";
import { Icon } from "@/components/Icon";
import { asLang, lhref } from "@/lib/i18n";
import { SuccessPay } from "@/components/OrderPay";

const T = {
  uk: {
    meta: "Замовлення прийнято", title: "Дякуємо! Замовлення прийнято", number: "Номер замовлення",
    text: "Менеджер зателефонує протягом години в робочий час (10:00–19:00), уточнить розмір і доставку. Після відправки надішлемо номер ТТН.",
    catalog: "Повернутися в каталог", home: "На головну", track: "Відстежити замовлення",
    trackHint: "Статус і номер ТТН — на сторінці відстеження: потрібні номер замовлення й ваш телефон.",
    giftOnly: "Щойно оплата надійде, надішлемо код сертифіката на e-mail або в месенджер.",
    giftToo: "Код подарункового сертифіката надішлемо після оплати.",
  },
  en: {
    meta: "Order received", title: "Thank you! We've received your order", number: "Order number",
    text: "Our manager will call you within an hour during working hours (10:00–19:00, Kyiv time) to confirm the size and delivery. Once the parcel ships, we'll send you the tracking number.",
    catalog: "Back to the catalogue", home: "To the home page", track: "Track your order",
    trackHint: "Status and tracking number are on the tracking page: you'll need the order number and your phone.",
    giftOnly: "Once the payment arrives, we'll send the gift card code to your email or messenger.",
    giftToo: "We'll send the gift card code once the order is paid.",
  },
};

export async function generateMetadata({ params }: { params: Promise<{ lang: string }> }): Promise<Metadata> {
  return { title: T[asLang((await params).lang)].meta };
}

export default async function Success({ params, searchParams }: { params: Promise<{ lang: string }>; searchParams: Promise<{ n?: string; g?: string }> }) {
  const lang = asLang((await params).lang);
  const t = T[lang];
  const { n, g } = await searchParams;
  const number = (n || "").replace(/[^A-Z0-9-]/gi, "").slice(0, 20).toUpperCase();
  return (
    <div className="container-ws flex flex-col items-center py-20 text-center">
      <span className="grid h-16 w-16 place-items-center rounded-full bg-success/10 text-success"><Icon name="check" size={32} /></span>
      <h1 className="h2 mt-6">{t.title}</h1>
      {number && <p className="body-l mt-3">{t.number}: <b>{number}</b></p>}
      <p className="body-m mt-3 max-w-[520px] text-fg-muted">{g === "2" ? t.giftOnly : g === "1" ? `${t.text} ${t.giftToo}` : t.text}</p>
      {number && <SuccessPay number={number} />}
      {number && g !== "2" && <p className="caption mt-6 max-w-[520px] text-fg-subtle">{t.trackHint}</p>}
      <div className="mt-4 flex flex-wrap justify-center gap-3">
        {number && g !== "2" && <Link href={lhref(lang, `/track?n=${encodeURIComponent(number)}`)} className="btn btn-primary"><Icon name="truck" size={18} /> {t.track}</Link>}
        <Link href={lhref(lang, "/catalog")} className={number && g !== "2" ? "btn btn-secondary" : "btn btn-primary"}>{t.catalog}</Link>
      </div>
    </div>
  );
}
