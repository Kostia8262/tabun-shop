import Link from "next/link";
import { notFound } from "next/navigation";
import { getOrder } from "@/lib/shop";
import { carrierLabel, channelLabel, paymentLabel, trackingUrl } from "@/lib/shop-meta";
import { dtFull, money } from "@/components/admin/format";
import { Card, StatusBadge } from "@/components/admin/blocks";
import { Icon } from "@/components/Icon";
import { CopyButton, NpPanel, OrderEditForm, StatusControls } from "./parts";
import { npEnabled } from "@/lib/np";
import { requireAdmin } from "@/lib/auth";
import { giftsOfOrder } from "@/lib/gift";
import { giftStatusLabel, isGiftSku } from "@/lib/gift-meta";

export async function generateMetadata({ params }: { params: Promise<{ number: string }> }) {
  return { title: `Замовлення ${(await params).number}` };
}

export default async function OrderPage({ params }: { params: Promise<{ number: string }> }) {
  await requireAdmin(); // перевірка в самій сторінці: RSC-запит може оминути layout
  const data = getOrder(decodeURIComponent((await params).number));
  if (!data) notFound();
  const { order: o, items, events } = data;
  const gifts = giftsOfOrder(o.id);
  const digital = o.carrier === "digital";
  const attribution = JSON.parse(o.attribution || "{}") as Record<string, string>;
  const margin = o.total - o.cogs - o.fees - o.shipping_cost;
  const shipText = [
    o.recipient_name || o.customer_name, // текст для накладної — на отримувача, якщо це інша людина
    o.recipient_phone || o.customer_phone,
    `${carrierLabel(o.carrier)}: ${o.city}, ${o.branch}`,
    o.payment === "cod" && !o.paid ? `Накладений платіж: ${o.total - (o.prepaid || 0)} грн${o.prepaid ? ` (передоплата ${o.prepaid} грн)` : ""}` : "Оплачено, без накладеного платежу",
    `Опис: ${items.map((i) => `куртка джинсова ${i.size}`).join(", ")}; оголошена вартість ${o.total + (o.gift_amount || 0)} грн`,
  ].filter(Boolean).join("\n");
  const track = trackingUrl(o.carrier, o.ttn || "");
  const customer = (
<Card title="Покупець">
            <p className="body-m font-semibold">{o.customer_name}</p>
            <div className="mt-2 flex flex-wrap gap-2">
              {o.customer_phone && <a href={`tel:${o.customer_phone.replace(/[^\d+]/g, "")}`} className="btn btn-secondary btn-s"><Icon name="phone" size={16} /> {o.customer_phone}</a>}
              {o.customer_phone && <a href={`viber://chat?number=${o.customer_phone.replace(/\D/g, "")}`} className="btn btn-secondary btn-s">Viber</a>}
            </div>
            {o.recipient_name && (
              <p className="body-s mt-3 rounded-s bg-accent-soft p-3">
                <span className="caption block text-fg-subtle">Отримувач — інша людина (на нього ТТН)</span>
                {o.recipient_name} · <a href={`tel:${(o.recipient_phone || "").replace(/[^\d+]/g, "")}`} className="underline">{o.recipient_phone}</a>
              </p>
            )}
            {o.customer_email && <a href={`mailto:${o.customer_email}`} className="body-s mt-3 block break-all underline">{o.customer_email}</a>}
            {o.comment && <p className="body-s mt-3 rounded-s bg-surface-alt p-3"><span className="caption block text-fg-subtle">Коментар покупця</span>{o.comment}</p>}
          </Card>
  );

  return (
    <div>
      <Link href="/admin/orders" className="caption inline-flex items-center gap-1 text-fg-subtle"><Icon name="chevronLeft" size={14} /> Замовлення</Link>
      <div className="mb-6 mt-2 flex flex-wrap items-center gap-3">
        <h1 className="h3">{o.number}</h1>
        <StatusBadge status={o.status} />
        {o.paid ? <span className="caption rounded-xs bg-[#3f6b3a1f] px-1.5 py-0.5 text-success">Оплачено</span> : <span className="caption rounded-xs bg-surface-alt px-1.5 py-0.5 text-fg-subtle">Не оплачено</span>}
        <span className="caption w-full text-fg-subtle">{dtFull(o.created_at)} · {channelLabel(o.channel)}{o.external_id ? ` · №${o.external_id}` : ""} · {paymentLabel(o.payment)}</span>
      </div>

      <div className="grid gap-5 lg:grid-cols-[1fr_340px]">
        <div className="space-y-5">
          <Card title="Статус">
            <StatusControls number={o.number} status={o.status} />
          </Card>
          <div className="lg:hidden">{customer}</div>

          <Card title="Товари">
            <ul className="divide-y divide-line">
              {items.map((i) => (
                <li key={i.sku} className="flex items-center justify-between gap-3 py-2.5">
                  {isGiftSku(i.sku)
                    ? <span className="min-w-0"><span className="body-s flex items-center gap-1.5 font-medium"><Icon name="gift" size={16} /> {i.name}</span><span className="caption block text-fg-subtle">Електронний, без складу · {i.qty} шт. × {money(i.price)}</span></span>
                    : <span className="min-w-0"><Link href={`/product/${i.slug}`} target="_blank" className="body-s font-medium hover:underline">{i.name}</Link><span className="caption block text-fg-subtle">Розмір {i.size} · {i.qty} шт. × {money(i.price)}</span></span>}
                  <span className="body-s shrink-0 font-semibold tabular-nums">{money(i.price * i.qty)}</span>
                </li>
              ))}
            </ul>
            <dl className="body-s mt-3 space-y-1 border-t border-line pt-3">
              <Row k="Сума товарів" v={money(o.subtotal)} />
              {o.discount > 0 && <Row k={`Знижка${o.promo ? ` (${o.promo})` : ""}`} v={`−${money(o.discount)}`} />}
              {o.gift_amount > 0 && <Row k={`Сертифікат ${o.gift_code}`} v={`−${money(o.gift_amount)}`} />}
              <Row k="До сплати" v={money(o.total)} strong />
              <Row k="Собівартість" v={money(o.cogs)} muted />
              <Row k="Комісії й доставка" v={money(o.fees + o.shipping_cost)} muted />
              <Row k="Маржа" v={money(margin)} muted />
            </dl>
          </Card>

          {gifts.length > 0 && (
            <Card title="Подарункові сертифікати">
              <ul className="divide-y divide-line">
                {gifts.map((g) => (
                  <li key={g.id} className="py-3">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      {g.code
                        ? <span className="body-m font-semibold tabular-nums tracking-wide">{g.code}</span>
                        : <span className="body-s text-fg-subtle">Код зʼявиться, щойно позначите «Оплату отримано»</span>}
                      <span className="caption rounded-xs bg-surface-alt px-1.5 py-0.5">{giftStatusLabel(g.status)}</span>
                    </div>
                    <p className="caption mt-1 text-fg-subtle">
                      Номінал {money(g.amount)} · залишок {money(g.balance)}{g.expires_at ? ` · діє до ${dtFull(g.expires_at).split(",")[0]}` : ""}
                    </p>
                    {(g.to_name || g.from_name || g.recipient) && (
                      <p className="body-s mt-1">{[g.to_name && `Кому: ${g.to_name}`, g.from_name && `Від: ${g.from_name}`, g.recipient && `Контакт одержувача: ${g.recipient}`].filter(Boolean).join(" · ")}</p>
                    )}
                    {g.message && <p className="body-s mt-2 whitespace-pre-line rounded-s bg-surface-alt p-3">{g.message}</p>}
                    {g.code && <div className="mt-2"><CopyButton text={`Подарунковий сертифікат TABUN\nКод: ${g.code}\nНомінал: ${g.amount} ₴\nДіє до: ${g.expires_at ? dtFull(g.expires_at).split(",")[0] : "—"}${g.message ? `\n\n${g.message}` : ""}\n\nВведіть код під час оформлення замовлення в полі «Промокод або сертифікат».`} /></div>}
                  </li>
                ))}
              </ul>
              <p className="caption mt-2 text-fg-subtle">Усі сертифікати — у розділі <Link href="/admin/gifts" className="underline">Сертифікати</Link>.</p>
            </Card>
          )}

          {!digital && <Card title="Відправка">
            <NpPanel o={o} enabled={npEnabled()} />
            <div className="rounded-s bg-surface-alt p-3">
              <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
                <pre className="body-s min-w-0 whitespace-pre-wrap font-sans">{shipText}</pre>
                <CopyButton text={shipText} />
              </div>
            </div>
            <p className="caption mt-2 text-fg-subtle">
              Скопіюйте в кабінет{" "}
              {o.carrier === "ukrposhta" || o.carrier === "intl" ? <a className="underline" href="https://ok.ukrposhta.ua/" target="_blank" rel="noopener noreferrer">Укрпошти</a> : <a className="underline" href="https://new.novaposhta.ua/" target="_blank" rel="noopener noreferrer">Нової пошти</a>}
              , створіть накладну і впишіть номер нижче — статус зміниться на «Відправлене» кнопкою вище.
            </p>
            {track && <a href={track} target="_blank" rel="noopener noreferrer" className="body-s mt-3 inline-flex items-center gap-1 font-semibold text-primary underline">Відстежити {o.ttn} <Icon name="arrowRight" size={14} /></a>}
          </Card>}

          <Card title="Дані замовлення">
            <OrderEditForm o={o} />
          </Card>
        </div>

        <div className="space-y-5">
          <div className="hidden lg:block">{customer}</div>

          {Object.keys(attribution).length > 0 && (
            <Card title="Звідки прийшов">
              <dl className="caption space-y-1">
                {Object.entries(attribution).map(([k, v]) => (
                  <div key={k} className="flex gap-2"><dt className="w-24 shrink-0 text-fg-subtle">{k}</dt><dd className="min-w-0 break-all">{v}</dd></div>
                ))}
              </dl>
            </Card>
          )}

          <Card title="Історія">
            <ol className="space-y-3">
              {events.map((e, i) => (
                <li key={i} className="caption">
                  <span className="text-fg-subtle">{dtFull(e.at)} · {e.by === "site" ? "сайт" : e.by}</span>
                  <span className="body-s block">{e.kind === "created" ? `Створено: ${e.note}` : e.note}</span>
                </li>
              ))}
            </ol>
          </Card>
        </div>
      </div>
    </div>
  );
}

function Row({ k, v, strong, muted }: { k: string; v: string; strong?: boolean; muted?: boolean }) {
  return (
    <div className={`flex justify-between gap-3 ${muted ? "text-fg-subtle" : ""}`}>
      <dt>{k}</dt>
      <dd className={`tabular-nums ${strong ? "font-semibold" : ""}`}>{v}</dd>
    </div>
  );
}
