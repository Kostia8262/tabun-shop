import Link from "next/link";
import { InfoPage, Section } from "@/components/InfoPage";
import { COD_FEE, COD_FEE_EN, COD_PREPAY, FREE_SHIPPING_FROM, SHIP_ESTIMATE, SHIP_ESTIMATE_EN, formatPrice } from "@/lib/catalog";
import { asLang, lhref } from "@/lib/i18n";

type P = { params: Promise<{ lang: string }> };

export async function generateMetadata({ params }: P) {
  const lang = asLang((await params).lang);
  return { title: lang === "en" ? "Delivery & payment" : "Доставка та оплата" };
}

export default async function Delivery({ params }: P) {
  const lang = asLang((await params).lang);
  if (lang === "en") {
    const h = (p: string) => lhref(lang, p);
    return (
      <InfoPage
        lang={lang}
        title="Delivery & payment"
        crumb="Delivery & payment"
        lead={`Ready-made jackets ship within 1–2 working days. Delivery is on us for orders from ${formatPrice(FREE_SHIPPING_FROM)}.`}
        toc={[
          { id: "delivery", title: "Delivery" },
          { id: "payment", title: "Payment" },
          { id: "order", title: "How an order works" },
          { id: "abroad", title: "Outside Ukraine" },
        ]}
      >
        <Section id="delivery" title="Delivery within Ukraine">
          <div className="-mx-1 overflow-x-auto">
            <table>
              <thead><tr><th>Method</th><th>Time</th><th>Cost</th></tr></thead>
              <tbody>
                <tr><td><b>Nova Poshta</b> — branch or parcel locker</td><td>1–3 days</td><td>carrier’s rate ({SHIP_ESTIMATE_EN["np-branch"]})</td></tr>
                <tr><td><b>Nova Poshta</b> — courier to your door</td><td>1–3 days</td><td>carrier’s rate ({SHIP_ESTIMATE_EN["np-courier"]})</td></tr>
                <tr><td><b>Ukrposhta</b> — branch</td><td>3–5 days</td><td>carrier’s rate ({SHIP_ESTIMATE_EN["up-branch"]})</td></tr>
              </tbody>
            </table>
          </div>
          <p>For orders from {formatPrice(FREE_SHIPPING_FROM)} we pay for delivery. Prices in brackets are rough figures for one jacket; the carrier calculates the exact amount from the weight and declared value. Once the parcel is on its way, we’ll send you the tracking number by SMS or messenger.</p>
        </Section>
        <Section id="payment" title="Payment">
          <ul>
            <li><b>By card online</b> — right after you place the order, on the plata by mono or WayForPay page: any card, Apple Pay or Google Pay. The receipt comes to your phone or e-mail.</li>
            <li><b>Pay on delivery</b> — a {formatPrice(COD_PREPAY)} prepayment by card, and you pay the rest at the branch. The carrier charges a transfer fee at its own rate: Nova Poshta {COD_FEE_EN.np}, Ukrposhta {COD_FEE_EN.up}.</li>
            <li><b>Why the {formatPrice(COD_PREPAY)} prepayment</b> — so you can order a jacket and try it on at the branch. It covers shipping there and back if you don’t collect the parcel; if you do, it counts towards the price of the jacket.</li>
            <li><b>Custom embroidery</b> — 50% once the sketch is approved, the rest before dispatch.</li>
          </ul>
        </Section>
        <Section id="order" title="How an order works">
          <ol className="steps">
            <li>You place an order on the site — and we reserve the jacket for you straight away.</li>
            <li>Within one working day we call or message you to confirm the size and delivery.</li>
            <li>We pack it in a box with paper so the embroidery doesn’t get creased, and send it off.</li>
            <li>You collect it and try it on at the branch. Not right? <Link href={h("/returns")}>Exchange or return within 14 days</Link>.</li>
          </ol>
        </Section>
        <Section id="abroad" title="Outside Ukraine">
          <p>Ordering from abroad? <Link href={h("/contacts")}>Message us</Link> and we’ll find a way.</p>
          <p className="note">Our <Link href={h("/sizes")}>size guide</Link> will help you pick a size, and the <Link href={h("/care")}>care tips</Link> will keep the embroidery looking good.</p>
        </Section>
      </InfoPage>
    );
  }
  return (
    <InfoPage
      lang={lang}
      title="Доставка та оплата"
      crumb="Доставка та оплата"
      lead={`Готові куртки відправляємо за 1–2 робочі дні. Від ${formatPrice(FREE_SHIPPING_FROM)} доставка за наш рахунок.`}
      toc={[
        { id: "delivery", title: "Доставка" },
        { id: "payment", title: "Оплата" },
        { id: "order", title: "Як проходить замовлення" },
        { id: "abroad", title: "За кордон" },
      ]}
    >
      <Section id="delivery" title="Доставка по Україні">
        <div className="-mx-1 overflow-x-auto">
          <table>
            <thead><tr><th>Спосіб</th><th>Строк</th><th>Вартість</th></tr></thead>
            <tbody>
              <tr><td><b>Нова пошта</b> — відділення або поштомат</td><td>1–3 дні</td><td>за тарифом перевізника ({SHIP_ESTIMATE["np-branch"]})</td></tr>
              <tr><td><b>Нова пошта</b> — курʼєр на адресу</td><td>1–3 дні</td><td>за тарифом перевізника ({SHIP_ESTIMATE["np-courier"]})</td></tr>
              <tr><td><b>Укрпошта</b> — відділення</td><td>3–5 днів</td><td>за тарифом перевізника ({SHIP_ESTIMATE["up-branch"]})</td></tr>
            </tbody>
          </table>
        </div>
        <p>Для замовлень від {formatPrice(FREE_SHIPPING_FROM)} доставку оплачуємо ми. Ціни в дужках — орієнтовні для однієї куртки, точну суму рахує перевізник за вагою й оголошеною вартістю. Після відправки надішлемо номер накладної в SMS або месенджер.</p>
      </Section>
      <Section id="payment" title="Оплата">
        <ul>
          <li><b>Карткою онлайн</b> — одразу після оформлення, на сторінці plata by mono або WayForPay: будь-якою карткою, Apple Pay чи Google Pay. Чек прийде на телефон або e-mail.</li>
          <li><b>При отриманні</b> — передоплата {formatPrice(COD_PREPAY)} на картку, решту сплачуєте у відділенні. Комісія за переказ — за тарифом перевізника: Нова пошта {COD_FEE.np}, Укрпошта {COD_FEE.up}.</li>
          <li><b>Навіщо передоплата {formatPrice(COD_PREPAY)}</b> — щоб куртку можна було замовити й поміряти у відділенні. Вона покриває доставку туди й назад, якщо посилку не заберете; якщо заберете — враховуємо її в ціні куртки.</li>
          <li><b>Вишивка на замовлення</b> — 50 % після погодження ескізу, решта перед відправкою.</li>
        </ul>
      </Section>
      <Section id="order" title="Як проходить замовлення">
        <ol className="steps">
          <li>Оформлюєте замовлення на сайті — куртку одразу резервуємо за вами.</li>
          <li>Протягом робочого дня телефонуємо або пишемо, щоб підтвердити розмір і доставку.</li>
          <li>Пакуємо в коробку з папером, щоб вишивка не мʼялася, і відправляємо.</li>
          <li>Отримуєте, міряєте у відділенні. Не підійшло — <Link href="/returns">обмін або повернення 14 днів</Link>.</li>
        </ol>
      </Section>
      <Section id="abroad" title="За кордон">
        <p>Замовлення з-за кордону — <Link href="/contacts">напишіть нам</Link>, підберемо спосіб.</p>
        <p className="note">Розмір підібрати допоможе <Link href="/sizes">таблиця розмірів</Link>, а зберегти вишивку — <Link href="/care">поради з догляду</Link>.</p>
      </Section>
    </InfoPage>
  );
}
