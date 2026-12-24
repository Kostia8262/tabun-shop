import Link from "next/link";
import { InfoPage, Section } from "@/components/InfoPage";
import { COD_FEE, COD_PREPAY, FREE_SHIPPING_FROM, SHIP_ESTIMATE, formatPrice } from "@/lib/catalog";

export const metadata = { title: "Доставка та оплата" };

export default function Delivery() {
  return (
    <InfoPage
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
          <li><b>Карткою онлайн</b> — після підтвердження замовлення надішлемо посилання на оплату. Чек прийде на телефон або e-mail.</li>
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
        <p>Міжнародну доставку готуємо: відправлення «Укрпоштою» та магазин на Etsy. Поки що напишіть нам — порахуємо доставку у вашу країну індивідуально.</p>
        <p className="note">Розмір підібрати допоможе <Link href="/sizes">таблиця розмірів</Link>, а зберегти вишивку — <Link href="/care">поради з догляду</Link>.</p>
      </Section>
    </InfoPage>
  );
}
