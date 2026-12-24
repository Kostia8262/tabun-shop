import { InfoPage, Section } from "@/components/InfoPage";
import { COMPANY } from "@/lib/company";

export const metadata = { title: "Контакти" };

const card = "rounded-m border border-line bg-surface p-5 !no-underline transition-colors hover:border-line-strong";

export default function Contacts() {
  return (
    <InfoPage title="Контакти" crumb="Контакти" lead={`Відповідаємо ${COMPANY.hours}. Найшвидше — в месенджері.`}>
      <div className="grid gap-4 sm:grid-cols-2">
        <a href={COMPANY.phoneHref} className={card}>
          <span className="caption block text-fg-subtle">Телефон, Viber</span>
          <span className="h5 mt-1 block text-fg">{COMPANY.phone}</span>
        </a>
        <a href={`mailto:${COMPANY.email}`} className={card}>
          <span className="caption block text-fg-subtle">E-mail</span>
          <span className="h5 mt-1 block break-all text-fg">{COMPANY.email}</span>
        </a>
        <a href={COMPANY.telegram} target="_blank" rel="noopener noreferrer" className={card}>
          <span className="caption block text-fg-subtle">Telegram</span>
          <span className="h5 mt-1 block text-fg">Написати →</span>
        </a>
        <a href={COMPANY.instagram} target="_blank" rel="noopener noreferrer" className={card}>
          <span className="caption block text-fg-subtle">Instagram</span>
          <span className="h5 mt-1 block text-fg">Роботи й новинки →</span>
        </a>
      </div>
      <Section id="seller" title="Продавець">
        <p>{COMPANY.seller}<br />РНОКПП: {COMPANY.taxId}<br />Адреса для листів і повернень: {COMPANY.address}</p>
        {COMPANY.isDraft && <p className="note">Тестовий стенд: контакти й реквізити умовні, справжні зʼявляться перед запуском.</p>}
      </Section>
    </InfoPage>
  );
}
