import Link from "next/link";
import { Icon } from "@/components/Icon";
import { asLang, lhref } from "@/lib/i18n";
import { TrackForm } from "./TrackForm";

type P = { params: Promise<{ lang: string }> };

const META = {
  uk: { title: "Відстежити замовлення", description: "Статус замовлення TABUN і номер накладної без входу в кабінет: потрібні лише номер замовлення й телефон." },
  en: { title: "Track your order", description: "Check your TABUN order status and tracking number without signing in: all you need is your order number and phone." },
};

export async function generateMetadata({ params }: P) {
  const lang = asLang((await params).lang);
  return { title: META[lang].title, description: META[lang].description };
}

export default async function Track({ params }: P) {
  const lang = asLang((await params).lang);
  const en = lang === "en";
  return (
    <div className="container-ws pb-[var(--ws-section-y)]">
      <nav aria-label={en ? "Breadcrumbs" : "Хлібні крихти"} className="caption flex items-center gap-2 py-5 text-fg-subtle">
        <Link href={lhref(lang, "/")}>{en ? "Home" : "Головна"}</Link> <Icon name="chevronRight" size={12} /> <span className="text-fg">{META[lang].title}</span>
      </nav>
      <div className="mx-auto max-w-[560px] pt-4">
        <h1 className="h2">{META[lang].title}</h1>
        <p className="body-m mt-3 text-fg-muted">
          {en
            ? "Enter the order number shown after checkout and the phone number you used when ordering."
            : "Введіть номер замовлення, який ми показали після оформлення, і телефон, який ви тоді вказали."}
        </p>
        <TrackForm />
      </div>
    </div>
  );
}
