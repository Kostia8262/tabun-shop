import { InfoPage } from "@/components/InfoPage";
import { Icon } from "@/components/Icon";
import { COMPANY, COMPANY_EN, HAS_EMAIL } from "@/lib/company";
import { asLang } from "@/lib/i18n";

type P = { params: Promise<{ lang: string }> };

export async function generateMetadata({ params }: P) {
  const lang = asLang((await params).lang);
  return { title: lang === "en" ? "Contacts" : "Контакти" };
}

const card = "rounded-m border border-line bg-surface p-5 !no-underline transition-colors hover:border-line-strong";
const msg = "flex items-center gap-3 rounded-m border border-line bg-surface p-4 !no-underline transition-colors hover:border-line-strong";

const T = {
  uk: {
    title: "Контакти",
    lead: `Відповідаємо ${COMPANY.hours}. Найшвидше — в месенджері.`,
    phone: "Телефон",
    socials: "Соцмережі",
    seller: "Продавець:",
    taxId: "РНОКПП",
    req: { seller: COMPANY.seller, registry: COMPANY.registry, address: COMPANY.address, bank: COMPANY.bank },
  },
  en: {
    title: "Contacts",
    lead: `We’re here ${COMPANY_EN.hours}. Messengers are the quickest way to reach us.`,
    phone: "Phone",
    socials: "Social media",
    seller: "Seller:",
    taxId: "Tax ID (RNOKPP)",
    req: { seller: COMPANY_EN.seller, registry: COMPANY_EN.registry, address: COMPANY_EN.address, bank: COMPANY_EN.bank },
  },
};

export default async function Contacts({ params }: P) {
  const lang = asLang((await params).lang);
  const t = T[lang];
  const m = COMPANY.messengers;
  return (
    <InfoPage lang={lang} title={t.title} crumb={t.title} lead={t.lead}>
      <div className="grid gap-4 sm:grid-cols-2">
        <a href={COMPANY.phoneHref} className={card}>
          <span className="caption block text-fg-subtle">{t.phone} · Telegram · Viber</span>
          <span className="body-l mt-1 block font-bold tabular-nums tracking-wide text-fg">{COMPANY.phone}</span>
        </a>
        <a href={COMPANY.phone2Href} className={card}>
          <span className="caption block text-fg-subtle">{t.phone} · WhatsApp</span>
          <span className="body-l mt-1 block font-bold tabular-nums tracking-wide text-fg">{COMPANY.phone2}</span>
        </a>
      </div>

      <div className="mt-4 grid gap-3 sm:grid-cols-3">
        <a href={m.telegram} target="_blank" rel="noopener noreferrer" className={msg}>
          <Icon name="telegram" size={22} className="text-[#229ED9]" />
          <span><span className="body-s block font-bold text-fg">Telegram</span><span className="caption tabular-nums text-fg-subtle">+38 068 252 28 76</span></span>
        </a>
        <a href={m.viber} className={msg}>
          <Icon name="viber" size={22} className="text-[#7360F2]" />
          <span><span className="body-s block font-bold text-fg">Viber</span><span className="caption tabular-nums text-fg-subtle">+38 068 252 28 76</span></span>
        </a>
        <a href={m.whatsapp} target="_blank" rel="noopener noreferrer" className={msg}>
          <Icon name="whatsapp" size={22} className="text-[#25D366]" />
          <span><span className="body-s block font-bold text-fg">WhatsApp</span><span className="caption tabular-nums text-fg-subtle">+38 095 462 46 72</span></span>
        </a>
      </div>

      <div className="mt-4 grid gap-4 sm:grid-cols-2">
        {HAS_EMAIL && (
          <a href={`mailto:${COMPANY.email}`} className={card}>
            <span className="caption block text-fg-subtle">E-mail</span>
            <span className="body-l mt-1 block break-all font-bold text-fg">{COMPANY.email}</span>
          </a>
        )}
        <div className={card}>
          <span className="caption block text-fg-subtle">{t.socials}</span>
          <span className="mt-2 flex gap-2">
            {COMPANY.socials.map((s) => (
              <a key={s.name} href={s.href} aria-label={s.name} title={s.name} className="grid h-9 w-9 place-items-center rounded-s border border-line-strong text-fg-muted !no-underline hover:text-primary">
                <Icon name={s.icon} size={18} />
              </a>
            ))}
          </span>
        </div>
      </div>

      <div id="seller" className="mt-10 border-t border-line pt-4 caption leading-5 text-fg-subtle">
        <span className="font-bold text-fg-muted">{t.seller}</span> {t.req.seller} · {t.req.registry} · {t.taxId} {COMPANY.taxId}
        <br />{t.req.address} · IBAN <span className="tabular-nums">{COMPANY.iban}</span>, {t.req.bank}
      </div>
    </InfoPage>
  );
}
