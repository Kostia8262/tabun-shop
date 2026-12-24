import { InfoPage } from "@/components/InfoPage";
import { Icon } from "@/components/Icon";
import { COMPANY } from "@/lib/company";

export const metadata = { title: "Контакти" };

const card = "rounded-m border border-line bg-surface p-5 !no-underline transition-colors hover:border-line-strong";
const msg = "flex items-center gap-3 rounded-m border border-line bg-surface p-4 !no-underline transition-colors hover:border-line-strong";

export default function Contacts() {
  const m = COMPANY.messengers;
  return (
    <InfoPage title="Контакти" crumb="Контакти" lead={`Відповідаємо ${COMPANY.hours}. Найшвидше — в месенджері.`}>
      <div className="grid gap-4 sm:grid-cols-2">
        <a href={COMPANY.phoneHref} className={card}>
          <span className="caption block text-fg-subtle">Телефон · Telegram · Viber</span>
          <span className="body-l mt-1 block font-semibold tabular-nums tracking-wide text-fg">{COMPANY.phone}</span>
        </a>
        <a href={COMPANY.phone2Href} className={card}>
          <span className="caption block text-fg-subtle">Телефон · WhatsApp</span>
          <span className="body-l mt-1 block font-semibold tabular-nums tracking-wide text-fg">{COMPANY.phone2}</span>
        </a>
      </div>

      <div className="mt-4 grid gap-3 sm:grid-cols-3">
        <a href={m.telegram} target="_blank" rel="noopener noreferrer" className={msg}>
          <Icon name="telegram" size={22} className="text-[#229ED9]" />
          <span><span className="body-s block font-semibold text-fg">Telegram</span><span className="caption tabular-nums text-fg-subtle">+38 068 252 28 76</span></span>
        </a>
        <a href={m.viber} className={msg}>
          <Icon name="viber" size={22} className="text-[#7360F2]" />
          <span><span className="body-s block font-semibold text-fg">Viber</span><span className="caption tabular-nums text-fg-subtle">+38 068 252 28 76</span></span>
        </a>
        <a href={m.whatsapp} target="_blank" rel="noopener noreferrer" className={msg}>
          <Icon name="whatsapp" size={22} className="text-[#25D366]" />
          <span><span className="body-s block font-semibold text-fg">WhatsApp</span><span className="caption tabular-nums text-fg-subtle">+38 095 462 46 72</span></span>
        </a>
      </div>

      <div className="mt-4 grid gap-4 sm:grid-cols-2">
        <a href={`mailto:${COMPANY.email}`} className={card}>
          <span className="caption block text-fg-subtle">E-mail</span>
          <span className="body-l mt-1 block break-all font-semibold text-fg">{COMPANY.email}</span>
        </a>
        <div className={card}>
          <span className="caption block text-fg-subtle">Соцмережі</span>
          <span className="mt-2 flex gap-2">
            {COMPANY.socials.map((s) => (
              <a key={s.name} href={s.href} aria-label={s.name} title={s.name} className="grid h-9 w-9 place-items-center rounded-full border border-line-strong text-fg-muted !no-underline hover:text-primary">
                <Icon name={s.icon} size={18} />
              </a>
            ))}
          </span>
        </div>
      </div>

      <div id="seller" className="mt-10 border-t border-line pt-4 caption leading-relaxed text-fg-subtle">
        <span className="font-semibold text-fg-muted">Продавець:</span> {COMPANY.seller} · {COMPANY.registry} · РНОКПП {COMPANY.taxId}
        <br />{COMPANY.address} · IBAN <span className="tabular-nums">{COMPANY.iban}</span>, {COMPANY.bank}
      </div>
    </InfoPage>
  );
}
