import { PageHead } from "@/components/PageHead";
import { asLang } from "@/lib/i18n";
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
      <PageHead
        lang={lang}
        crumbs={[{ label: META[lang].title }]}
        title={META[lang].title}
        lead={en
          ? "Enter the order number shown after checkout and the phone number you used when ordering."
          : "Введіть номер замовлення, який ми показали після оформлення, і телефон, який ви тоді вказали."}
      />
      <div className="max-w-(--measure-m)">
        <TrackForm />
      </div>
    </div>
  );
}
