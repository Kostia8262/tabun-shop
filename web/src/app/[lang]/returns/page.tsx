import Link from "next/link";
import { InfoPage, Section } from "@/components/InfoPage";
import { COMPANY, HAS_EMAIL } from "@/lib/company";
import { asLang, lhref } from "@/lib/i18n";

type P = { params: Promise<{ lang: string }> };

export async function generateMetadata({ params }: P) {
  const lang = asLang((await params).lang);
  return { title: lang === "en" ? "Exchanges & returns" : "Обмін і повернення" };
}

export default async function Returns({ params }: P) {
  const lang = asLang((await params).lang);
  if (lang === "en") {
    return (
      <InfoPage
        lang={lang}
        title="Exchanges & returns"
        crumb="Exchanges & returns"
        lead="Wrong size, or the jacket looks different from what you pictured? Return or exchange it within 14 days."
        toc={[
          { id: "terms", title: "Conditions" },
          { id: "how", title: "How to return" },
          { id: "money", title: "When you get your money back" },
          { id: "defect", title: "If something’s faulty" },
          { id: "custom", title: "Custom embroidery" },
        ]}
      >
        <Section id="terms" title="Conditions">
          <ul>
            <li>14 days from the day you receive the parcel;</li>
            <li>the jacket hasn’t been worn or washed, and the tags and packaging are intact;</li>
            <li>the buyer pays for return shipping; when exchanging for another size, the buyer also pays for shipping the new jacket.</li>
          </ul>
        </Section>
        <Section id="how" title="How to return">
          <ol className="steps">
            <li>Get in touch with your order number, what you’re returning and why — {HAS_EMAIL && <><a href={`mailto:${COMPANY.email}`}>{COMPANY.email}</a> or </>}<a href={COMPANY.phoneHref}>{COMPANY.phone}</a>{!HAS_EMAIL && " or any messenger"}.</li>
            <li>We’ll send you the branch address and confirm the exchange or return.</li>
            <li>Send the jacket by Nova Poshta or Ukrposhta and let us know the tracking number.</li>
            <li>Once it arrives and we’ve checked it, we’ll tell you when to expect the refund or when the new size is on its way.</li>
          </ol>
        </Section>
        <Section id="money" title="When you get your money back">
          <p>No later than 14 days from the day we receive the jacket back, using the same method you paid with. For card payments, how long it takes to reach your account depends on your bank.</p>
        </Section>
        <Section id="defect" title="If something’s faulty">
          <p>A seam coming undone, a flaw in the fabric or hardware — send us a photo. We’ll replace it, fix it or refund you, and we pay for shipping both ways.</p>
        </Section>
        <Section id="custom" title="Custom embroidery">
          <p>A piece embroidered from your own sketch is made just for you, so it can’t be returned simply because you don’t like it. Faults are fixed the same way as for our ready-made jackets.</p>
          <p className="note">Full terms are in section 8 of the <Link href={lhref(lang, "/legal/offer#return")}>public offer</Link>.</p>
        </Section>
      </InfoPage>
    );
  }
  return (
    <InfoPage
      lang={lang}
      title="Обмін і повернення"
      crumb="Обмін і повернення"
      lead="Не підійшов розмір чи куртка виглядає інакше, ніж ви уявляли, — поверніть або обміняйте її протягом 14 днів."
      toc={[
        { id: "terms", title: "Умови" },
        { id: "how", title: "Як повернути" },
        { id: "money", title: "Коли повернемо гроші" },
        { id: "defect", title: "Якщо є брак" },
        { id: "custom", title: "Вишивка на замовлення" },
      ]}
    >
      <Section id="terms" title="Умови">
        <ul>
          <li>14 днів з дня отримання посилки;</li>
          <li>куртку не носили й не прали, збережено бирки та упаковку;</li>
          <li>доставку назад оплачує покупець; під час обміну на інший розмір доставку нової куртки теж оплачує покупець.</li>
        </ul>
      </Section>
      <Section id="how" title="Як повернути">
        <ol className="steps">
          <li>Напишіть нам: номер замовлення, що повертаєте і чому — {HAS_EMAIL && <><a href={`mailto:${COMPANY.email}`}>{COMPANY.email}</a> або </>}<a href={COMPANY.phoneHref}>{COMPANY.phone}</a>{!HAS_EMAIL && " або в будь-який месенджер"}.</li>
          <li>Ми надішлемо адресу відділення й підтвердимо обмін або повернення.</li>
          <li>Відправте куртку «Новою поштою» чи «Укрпоштою» і надішліть номер накладної.</li>
          <li>Отримаємо, перевіримо — і повідомимо, коли надійдуть гроші або виїде новий розмір.</li>
        </ol>
      </Section>
      <Section id="money" title="Коли повернемо гроші">
        <p>Не пізніше ніж за 14 днів з дня, коли отримаємо куртку назад, — тим самим способом, яким ви платили. За карткової оплати строк зарахування залежить від банку.</p>
      </Section>
      <Section id="defect" title="Якщо є брак">
        <p>Розпущений шов, дефект тканини чи фурнітури — надішліть фото. Замінимо, виправимо або повернемо гроші, доставку в обидва боки оплачуємо ми.</p>
      </Section>
      <Section id="custom" title="Вишивка на замовлення">
        <p>Річ, вишиту за вашим ескізом, ми робимо тільки для вас, тому її не можна повернути, якщо вона просто не сподобалася. Брак виправляємо так само, як і для готових курток.</p>
        <p className="note">Повні умови — у розділі 8 <Link href="/legal/offer#return">публічної оферти</Link>.</p>
      </Section>
    </InfoPage>
  );
}
