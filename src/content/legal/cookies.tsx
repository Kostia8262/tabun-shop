import Link from "next/link";
import { COMPANY } from "@/lib/company";
import { Section, type TocItem } from "@/components/InfoPage";

export const cookiesToc: TocItem[] = [
  { id: "what", title: "1. Що це" },
  { id: "needed", title: "2. Необхідні" },
  { id: "ads", title: "3. Рекламні" },
  { id: "manage", title: "4. Як керувати" },
];

const NEEDED = [
  ["tabun_cart_v1", "Вміст кошика", "до очищення браузера"],
  ["tabun_fav_v1", "Обрані товари", "до очищення браузера"],
  ["tabun_consent_v1", "Що ви вже бачили банер про cookie", "до очищення браузера"],
  ["tabun_first_touch_v1", "Звідки ви прийшли вперше: utm-мітки, сторінка входу, gclid / fbclid", "до очищення браузера"],
];
const ADS = [
  ["_fbp", "Meta Pixel: впізнає браузер для оцінки реклами", "до 90 днів"],
  ["_fbc", "Meta Pixel: зберігає ідентифікатор кліку з реклами Facebook / Instagram", "до 90 днів"],
];

function Table({ rows }: { rows: string[][] }) {
  return (
    <div className="-mx-1 overflow-x-auto">
      <table>
        <thead><tr><th>Назва</th><th>Для чого</th><th>Строк</th></tr></thead>
        <tbody>{rows.map((r) => <tr key={r[0]}><td><code>{r[0]}</code></td><td>{r[1]}</td><td>{r[2]}</td></tr>)}</tbody>
      </table>
    </div>
  );
}

export function CookiesBody() {
  return (
    <>
      <p>Сайт {COMPANY.site} зберігає у вашому браузері невеликі записи — cookie та localStorage. Частина з них потрібна, щоб працював кошик, інші допомагають оцінювати рекламу.</p>

      <Section id="what" title="1. Що це">
        <p>Cookie і localStorage — це записи, які сайт залишає у вашому браузері й читає під час наступних відвідин. Вони не містять пароля чи даних картки.</p>
      </Section>

      <Section id="needed" title="2. Необхідні — працюють завжди">
        <p>Без них не збережеться кошик і обране. Дані лишаються у вашому браузері; на сервер вони потрапляють лише разом із замовленням.</p>
        <Table rows={NEEDED} />
      </Section>

      <Section id="ads" title="3. Рекламні">
        <p>Сайт підключає Meta Pixel. Він допомагає зрозуміти, яка реклама приводить покупців, і показувати її тим, кому вона цікава. Пікселю не передаються ваше імʼя, телефон чи e-mail.</p>
        <Table rows={ADS} />
      </Section>

      <Section id="manage" title="4. Як керувати">
        <ul>
          <li>Рекламні cookie можна заборонити в налаштуваннях браузера (блокування сторонніх cookie) або розширенням-блокувальником — кошик при цьому працюватиме.</li>
          <li>Обмежити рекламу на основі активності поза Facebook можна в налаштуваннях облікового запису Meta.</li>
          <li>Якщо заборонити всі cookie й локальне сховище, не працюватиме кошик.</li>
        </ul>
        <p>Як ми обробляємо персональні дані — у <Link href="/legal/privacy">Політиці конфіденційності</Link>.</p>
      </Section>
    </>
  );
}
