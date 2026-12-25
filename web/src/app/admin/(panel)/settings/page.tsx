import Link from "next/link";
import { getSetting } from "@/lib/db";
import { logout } from "@/app/admin/actions";
import { Card, PageTitle } from "@/components/admin/blocks";
import { NpCheckButton, NpSettingsForm, SettingsForm, TestButton, TgLoginButton } from "./SettingsForm";
import { loginEnabled } from "@/lib/customer";
import { npEnabled, npSettings } from "@/lib/np";
import { requireAdmin } from "@/lib/auth";
import { GIFTS_ON } from "@/lib/gift-meta";

export const metadata = { title: "Налаштування" };

export default async function Settings() {
  await requireAdmin(); // перевірка в самій сторінці: RSC-запит може оминути layout
  const tg = !!(process.env.TG_BOT_TOKEN && process.env.TG_CHAT_ID);
  const smtp = !!(process.env.SMTP_USER && process.env.SMTP_PASS);
  const np = npEnabled(), npSt = npSettings();
  const kinds = getSetting("email_kinds", "order,custom,stock").split(",");
  return (
    <div className="max-w-[760px] space-y-5">
      <PageTitle title="Налаштування" />
      <nav className="grid gap-2 lg:hidden" aria-label="Інші розділи">
        <Link href="/admin/products" className="body-s flex items-center justify-between rounded-m border border-line bg-surface p-4 font-medium">Товари: мітки й акції <span aria-hidden>→</span></Link>
        <Link href="/admin/hero" className="body-s flex items-center justify-between rounded-m border border-line bg-surface p-4 font-medium">Слайдер головної <span aria-hidden>→</span></Link>
        <Link href="/admin/mailing" className="body-s flex items-center justify-between rounded-m border border-line bg-surface p-4 font-medium">Розсилки <span aria-hidden>→</span></Link>
        {GIFTS_ON && <Link href="/admin/gifts" className="body-s flex items-center justify-between rounded-m border border-line bg-surface p-4 font-medium">Сертифікати <span aria-hidden>→</span></Link>}
      </nav>
      <Card title="Сповіщення">
        <ul className="body-s mb-5 space-y-2">
          <li className="flex items-center gap-2"><Dot on /> Адмінка — дзвіночок і спливне вікно, завжди</li>
          <li className="flex items-center gap-2"><Dot on={tg} /> Telegram — {tg ? "підключено" : "не підключено: потрібні TG_BOT_TOKEN і TG_CHAT_ID у .env сервера"}</li>
          <li className="flex items-center gap-2"><Dot on={smtp} /> Пошта — {smtp ? `надсилає з ${process.env.SMTP_USER}` : "не підключено: потрібні SMTP_USER і SMTP_PASS у .env сервера"}</li>
        </ul>
        <SettingsForm emails={getSetting("notify_emails")} kinds={kinds} fopLimit={getSetting("fop_limit", "0")} />
        <div className="mt-5 border-t border-line pt-5"><TestButton /></div>
      </Card>
      <Card title="Кабінет покупця">
        <ul className="body-s mb-5 space-y-2">
          <li className="flex items-center gap-2"><Dot on={loginEnabled()} /> Вхід за кодом у Telegram — {loginEnabled() ? `бот @${process.env.TG_BOT_USERNAME}` : "вимкнено: потрібні TG_BOT_TOKEN, TG_BOT_USERNAME і TG_WEBHOOK_SECRET у .env сервера"}</li>
        </ul>
        <p className="body-s mb-4 text-fg-muted">Після зміни бота чи адреси сайту натисніть кнопку ще раз — Telegram надсилатиме повідомлення бота на сайт.</p>
        {loginEnabled() && <TgLoginButton />}
      </Card>
      <Card title="Нова пошта">
        <ul className="body-s mb-5 space-y-2">
          <li className="flex items-center gap-2"><Dot on={np} /> Ключ API — {np ? "є на сервері" : "немає: потрібен NP_API_KEY у .env сервера (кабінет НП → Налаштування → Безпека)"}</li>
          <li className="flex items-center gap-2"><Dot on={!!npSt.senderName} /> Відправник — {npSt.senderName ? `${npSt.senderName}, ${npSt.senderPhone}` : "зʼявиться після перевірки ключа"}</li>
          <li className="flex items-center gap-2"><Dot on={!!npSt.whRef} /> Відділення відправки — {npSt.whRef ? `${npSt.cityName}, ${npSt.whName}` : "не обрано"}</li>
        </ul>
        <NpSettingsForm st={{ cityRef: npSt.cityRef, cityName: npSt.cityName, whRef: npSt.whRef, whName: npSt.whName, payer: npSt.payer, weight: npSt.weight, dims: npSt.dims, description: npSt.description, label: npSt.label }} />
        {np && <div className="mt-5 border-t border-line pt-5"><NpCheckButton /></div>}
      </Card>
      <Card title="Сесії">
        <p className="body-s text-fg-muted">Вхід тримається 30 днів на кожному пристрої. Загубили телефон — вийдіть на всіх пристроях.</p>
        <div className="mt-3 flex flex-wrap gap-2">
          <form action={logout}><button className="btn btn-secondary btn-s">Вийти</button></form>
          <form action={logout}><input type="hidden" name="all" value="1" /><button className="btn btn-secondary btn-s">Вийти на всіх пристроях</button></form>
        </div>
      </Card>
    </div>
  );
}

function Dot({ on }: { on?: boolean }) {
  return <span className={`size-2.5 shrink-0 rounded-full ${on ? "bg-success" : "bg-line-strong"}`} aria-hidden />;
}
