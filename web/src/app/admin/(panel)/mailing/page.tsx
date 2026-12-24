import Link from "next/link";
import { getDb } from "@/lib/db";
import { requireAdmin } from "@/lib/auth";
import { Card, Kpi, PageTitle } from "@/components/admin/blocks";
import { dtFull, money } from "@/components/admin/format";
import { PANEL_PROJECT, PANEL_PUBLIC, PanelError, panel, panelConfigured, type Campaign, type Contact, type Summary } from "@/lib/mailpanel";

export const metadata = { title: "Розсилки" };
export const dynamic = "force-dynamic";

// Розсилки живуть у SMM-панелі (листи, відправка, відписка, стоп-лист). Тут — вікно лише для читання:
// хто підписаний, що розіслали і скільки замовлень магазину принесла кожна розсилка (за utm_campaign).

type SP = { tab?: string; q?: string; status?: string; page?: string; id?: string };

const STATUS: Record<string, { label: string; cls: string }> = {
  active: { label: "Підписаний", cls: "bg-success/15 text-success" },
  unsubscribed: { label: "Відписався", cls: "bg-surface-alt text-fg-subtle" },
  bounced: { label: "Лист не дійшов", cls: "bg-accent-soft text-accent" },
  invalid: { label: "Хибна адреса", cls: "bg-accent-soft text-accent" },
};
const CAMPAIGN: Record<string, string> = { draft: "Чернетка", scheduled: "Заплановано", sending: "Надсилається", paused: "Пауза", done: "Надіслано", sent: "Надіслано", cancelled: "Скасовано", failed: "Збій" };
const SOURCE: Record<string, string> = { form: "Форма на сайті", crm_feed: "З CRM", import: "Імпорт", manual: "Вручну" };

const d = (s: string | null) => (s ? dtFull(s) : "—");
const pct = (a: number, b: number) => (b ? `${Math.round((a / b) * 1000) / 10} %` : "—");

function ordersByCampaign(utm: string[]) {
  const out = new Map<string, { n: number; sum: number }>();
  if (!utm.length) return out;
  const rows = getDb().prepare(`SELECT json_extract(attribution,'$.utm_campaign') AS c, count(*) AS n, coalesce(sum(total),0) AS sum
    FROM orders WHERE status NOT IN ('cancelled','returned') AND json_extract(attribution,'$.utm_campaign') IN (${utm.map(() => "?").join(",")})
    GROUP BY c`).all(...utm) as { c: string; n: number; sum: number }[];
  for (const r of rows) out.set(r.c, { n: r.n, sum: r.sum });
  return out;
}

function Tabs({ tab }: { tab: string }) {
  const t = [{ id: "subs", label: "Підписники" }, { id: "campaigns", label: "Розсилки" }];
  return (
    <div className="-mx-4 mb-4 flex gap-2 overflow-x-auto px-4 sm:mx-0 sm:px-0">
      {t.map((x) => (
        <Link key={x.id} href={`/admin/mailing?tab=${x.id}`} className={`body-s shrink-0 rounded-full border px-3.5 py-1.5 ${tab === x.id ? "border-primary bg-primary text-on-primary" : "border-line bg-surface text-fg-muted"}`}>{x.label}</Link>
      ))}
    </div>
  );
}

function Pager({ page, pages, href }: { page: number; pages: number; href: (p: number) => string }) {
  if (pages <= 1) return null;
  return (
    <div className="body-s mt-4 flex items-center justify-center gap-3">
      {page > 1 && <Link className="btn btn-secondary btn-s" href={href(page - 1)}>← Назад</Link>}
      <span className="text-fg-subtle tabular-nums">{page} з {pages}</span>
      {page < pages && <Link className="btn btn-secondary btn-s" href={href(page + 1)}>Далі →</Link>}
    </div>
  );
}

function Problem({ e }: { e: unknown }) {
  const msg = e instanceof PanelError ? e.message : "Сторінка розсилок дала збій — подробиці в журналі сервера";
  const status = e instanceof PanelError ? e.status : 502;
  return (
    <Card title={e instanceof PanelError ? "Панель розсилок не підключена" : "Помилка"}>
      <p className="body-s text-fg-muted">{msg}.</p>
      {(status === 503 || status === 401 || status === 400 || status === 403) && (
        <ol className="body-s mt-3 list-decimal space-y-1.5 pl-5 text-fg-muted">
          <li>У панелі: «Проєкти» → «Новий проєкт», код <b>{PANEL_PROJECT}</b>.</li>
          <li>«Відправники» — підключити скриньку Gmail магазину й обрати її в розсилках TABUN.</li>
          <li>«Налаштування» → ключі CRM → новий ключ лише на проєкт {PANEL_PROJECT}.</li>
          <li>Ключ — у <code>.env</code> сервера як <code>MAIL_PANEL_KEY</code>, потім перезапуск магазину.</li>
        </ol>
      )}
      <p className="caption mt-3 text-fg-subtle">Підписки з сайту тим часом не губляться: магазин пересилає їх у панель і зберігає копію у себе.</p>
    </Card>
  );
}

async function Subscribers({ sp }: { sp: SP }) {
  const q = (sp.q || "").slice(0, 80), status = STATUS[sp.status || ""] ? sp.status! : "", page = Math.max(1, Number(sp.page) || 1);
  const qs = new URLSearchParams({ project: PANEL_PROJECT, page: String(page), perPage: "50" });
  if (q) qs.set("q", q);
  if (status) qs.set("status", status);
  const r = await panel<{ total: number; page: number; pages: number; contacts: Contact[] }>(`contacts?${qs}`);
  const href = (p: number) => `/admin/mailing?${new URLSearchParams({ tab: "subs", ...(q && { q }), ...(status && { status }), page: String(p) })}`;
  return (
    <Card title={`Підписники · ${r.total}`}>
      <form className="mb-4 flex flex-wrap gap-2" action="/admin/mailing">
        <input type="hidden" name="tab" value="subs" />
        <input name="q" defaultValue={q} placeholder="Пошук за адресою" className="input min-w-0 flex-1 basis-48" />
        <select name="status" defaultValue={status} className="input w-auto">
          <option value="">Усі</option>
          {Object.entries(STATUS).map(([k, v]) => <option key={k} value={k}>{v.label}</option>)}
        </select>
        <button className="btn btn-secondary">Знайти</button>
      </form>
      {r.contacts.length === 0 ? (
        <p className="body-s py-6 text-center text-fg-subtle">{q || status ? "Нікого не знайдено." : "Підписників поки немає. Вони зʼявляться з форми в підвалі сайту."}</p>
      ) : (
        <ul className="divide-y divide-line">
          {r.contacts.map((c) => (
            <li key={c.email} className="flex flex-wrap items-center justify-between gap-x-4 gap-y-1 py-3">
              <div className="min-w-0">
                <p className="body-s break-all font-medium">{c.email}</p>
                <p className="caption text-fg-subtle">З {d(c.createdAt)}{c.lists[0] ? ` · ${SOURCE[c.lists[0].source] || c.lists[0].source}` : ""}{c.sentCount ? ` · листів: ${c.sentCount}, останній ${d(c.lastSentAt)}` : ""}</p>
              </div>
              <span className={`caption shrink-0 rounded-xs px-1.5 py-0.5 ${STATUS[c.status]?.cls || "bg-surface-alt text-fg-subtle"}`}>{STATUS[c.status]?.label || c.status}</span>
            </li>
          ))}
        </ul>
      )}
      <Pager page={r.page} pages={r.pages} href={href} />
    </Card>
  );
}

async function Campaigns({ sp }: { sp: SP }) {
  const page = Math.max(1, Number(sp.page) || 1);
  const r = await panel<{ total: number; page: number; pages: number; campaigns: Campaign[] }>(`campaigns?project=${PANEL_PROJECT}&page=${page}&perPage=20`);
  const orders = ordersByCampaign(r.campaigns.map((c) => c.utmCampaign).filter((x): x is string => !!x));
  if (!r.campaigns.length) return <Card title="Розсилки"><p className="body-s py-6 text-center text-fg-subtle">Розсилок ще не було. Лист пишеться й надсилається в панелі — тут зʼявиться його статистика й замовлення, які він приніс.</p></Card>;
  return (
    <>
      <ul className="grid gap-3 lg:grid-cols-2">
        {r.campaigns.map((c) => {
          const o = c.utmCampaign ? orders.get(c.utmCampaign) : undefined;
          return (
            <li key={c.id}>
              <Link href={`/admin/mailing?tab=campaigns&id=${c.id}`} className="block rounded-m border border-line bg-surface p-4 hover:border-line-strong">
                <div className="flex items-start justify-between gap-3">
                  <p className="body-s font-semibold">{c.title || c.subject}</p>
                  <span className="caption shrink-0 rounded-xs bg-surface-alt px-1.5 py-0.5 text-fg-subtle">{CAMPAIGN[c.status] || c.status}</span>
                </div>
                <p className="caption mt-1 text-fg-subtle">{d(c.finishedAt || c.startedAt || c.scheduledAt)}</p>
                <dl className="caption mt-3 grid grid-cols-4 gap-2 tabular-nums">
                  <div><dt className="text-fg-subtle">Надіслано</dt><dd className="body-s font-semibold">{c.sent}</dd></div>
                  <div><dt className="text-fg-subtle">Кліки</dt><dd className="body-s font-semibold">{c.clicks}</dd></div>
                  <div><dt className="text-fg-subtle">Відписки</dt><dd className="body-s font-semibold">{c.unsubscribed}</dd></div>
                  <div><dt className="text-fg-subtle">Замовлення</dt><dd className="body-s font-semibold">{o ? `${o.n} · ${money(o.sum)}` : "0"}</dd></div>
                </dl>
              </Link>
            </li>
          );
        })}
      </ul>
      <Pager page={r.page} pages={r.pages} href={(p) => `/admin/mailing?tab=campaigns&page=${p}`} />
    </>
  );
}

async function CampaignCard({ id }: { id: number }) {
  const c = await panel<Campaign>(`campaigns/${id}?project=${PANEL_PROJECT}`);
  const list = c.utmCampaign
    ? (getDb().prepare(`SELECT number, customer_name AS name, total, status, created_at FROM orders WHERE json_extract(attribution,'$.utm_campaign') = ? ORDER BY id DESC LIMIT 100`).all(c.utmCampaign) as { number: string; name: string; total: number; status: string; created_at: string }[])
    : [];
  const live = list.filter((o) => o.status !== "cancelled" && o.status !== "returned");
  return (
    <div className="space-y-4">
      <Link href="/admin/mailing?tab=campaigns" className="body-s text-primary underline">← Усі розсилки</Link>
      <Card title={c.title || c.subject} action={<span className="caption rounded-xs bg-surface-alt px-1.5 py-0.5 text-fg-subtle">{CAMPAIGN[c.status] || c.status}</span>}>
        <p className="body-s text-fg-muted">Тема: {c.subject}</p>
        <p className="caption mt-1 text-fg-subtle">Старт {d(c.startedAt || c.scheduledAt)} · завершено {d(c.finishedAt)}{c.utmCampaign ? ` · мітка ${c.utmCampaign}` : ""}</p>
        <div className="mt-4 grid grid-cols-2 gap-3 sm:grid-cols-4">
          <Kpi label="Аудиторія" value={String(c.audience)} />
          <Kpi label="Надіслано" value={String(c.sent)} hint={c.failed ? `не пішло: ${c.failed}` : undefined} />
          <Kpi label="Кліки" value={String(c.clicks)} hint={c.sent ? `на лист: ${(c.clicks / c.sent).toLocaleString("uk-UA", { maximumFractionDigits: 1 })}` : undefined} />
          <Kpi label="Відписки" value={String(c.unsubscribed)} hint={pct(c.unsubscribed, c.sent)} />
        </div>
      </Card>
      <Card title="Посилання з листа">
        {c.links?.length ? (
          <ul className="divide-y divide-line">{c.links.map((l) => <li key={l.label} className="body-s flex justify-between gap-3 py-2"><span className="min-w-0 break-all">{l.label}</span><span className="tabular-nums">{l.clicks}</span></li>)}</ul>
        ) : <p className="body-s text-fg-subtle">Кліків ще немає.</p>}
      </Card>
      <Card title={`Замовлення з листа · ${live.length} · ${money(live.reduce((s, o) => s + o.total, 0))}`}>
        {list.length ? (
          <ul className="divide-y divide-line">
            {list.map((o) => (
              <li key={o.number} className="body-s flex items-center justify-between gap-3 py-2">
                <Link href={`/admin/orders/${o.number}`} className="min-w-0 truncate text-primary underline">{o.number} · {o.name}</Link>
                <span className="shrink-0 tabular-nums">{money(o.total)}</span>
              </li>
            ))}
          </ul>
        ) : <p className="body-s text-fg-subtle">{c.utmCampaign ? `Замовлень з міткою ${c.utmCampaign} ще немає. Рахуються ті, хто перейшов з листа і оформив замовлення.` : "У розсилки немає utm-мітки — замовлення до неї не привʼязати."}</p>}
      </Card>
    </div>
  );
}

export default async function Mailing({ searchParams }: { searchParams: Promise<SP> }) {
  await requireAdmin(); // перевірка в самій сторінці: RSC-запит може оминути layout
  const sp = await searchParams;
  const tab = sp.tab === "campaigns" ? "campaigns" : "subs";
  const head = (
    <PageTitle title="Розсилки">
      <a href={PANEL_PUBLIC} target="_blank" rel="noopener noreferrer" className="btn btn-secondary btn-s">Листи в панелі ↗</a>
    </PageTitle>
  );
  if (!panelConfigured()) return <div className="max-w-[960px]">{head}<Problem e={new PanelError("Немає ключа панелі: MAIL_PANEL_KEY у .env сервера", 503)} /></div>;

  let body: React.ReactNode;
  try {
    const s = await panel<Summary>(`summary?project=${PANEL_PROJECT}`);
    const form = s.sources.form;
    const site = s.signupsBySite.reduce((a, x) => a + x.last30, 0);
    const id = Number(sp.id);
    body = (
      <>
        <div className="mb-5 grid grid-cols-2 gap-3 sm:grid-cols-4">
          <Kpi label="Підписані" value={String(s.totals.active)} hint={`усього адрес: ${s.totals.contacts}`} />
          <Kpi label="З форми сайту" value={String(form?.active ?? 0)} hint={`за 30 днів: +${site}`} />
          <Kpi label="Відписались" value={String(s.totals.unsubscribed)} />
          <Kpi label="Недійсні" value={String(s.totals.bounced + s.totals.invalid)} hint="лист не дійшов або хибна адреса" />
        </div>
        <Tabs tab={tab} />
        {tab === "campaigns" ? (Number.isInteger(id) && id > 0 ? await CampaignCard({ id }) : await Campaigns({ sp })) : await Subscribers({ sp })}
        <p className="caption mt-4 text-fg-subtle">Дані панелі на {d(s.updatedAt)}.</p>
      </>
    );
  } catch (e) {
    if (!(e instanceof PanelError)) console.error("admin/mailing", e);
    body = <Problem e={e} />;
  }
  return <div className="max-w-[960px]">{head}{body}</div>;
}
