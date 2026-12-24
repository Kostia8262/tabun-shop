import Link from "next/link";
import { InfoPage, Section } from "@/components/InfoPage";
import { Icon } from "@/components/Icon";
import { COD_FEE, COD_FEE_EN, COD_PREPAY, FREE_SHIPPING_FROM, SHIP_ESTIMATE, SHIP_ESTIMATE_EN, formatPrice } from "@/lib/catalog";
import { asLang, lhref, type Lang } from "@/lib/i18n";

type P = { params: Promise<{ lang: string }> };

// Відповідь — шматки тексту й посилань: з них збираємо і розмітку, і текст для FAQPage у JSON-LD.
// Кожен факт узято з наявних сторінок сайту (delivery, returns, sizes, care, custom, about, account) і констант catalog.ts.
type Part = string | { text: string; href: string };
type QA = { q: string; a: Part[] };
type Group = { id: string; title: string; items: QA[] };

const L = (text: string, href: string): Part => ({ text, href });

function groups(lang: Lang): Group[] {
  const p = formatPrice;
  if (lang === "en") {
    return [
      {
        id: "sizes", title: "Sizes & fit", items: [
          { q: "What sizes do you have and how do the jackets fit?", a: ["Our jackets come in sizes S to XXL. They have a western cut with a relaxed fit, without being baggy. Compare your chest, back length and sleeve measurements with the ", L("size guide", "/sizes"), "."] },
          { q: "I’m between two sizes. Which one should I choose?", a: ["Planning to wear it over a jumper or hoodie, size up; want a closer fit, size down. The insulated “Sherpa” style runs half a size smaller. Still unsure? Send us your height, weight and chest measurement via the ", L("contacts", "/contacts"), " page."] },
        ],
      },
      {
        id: "delivery", title: "Delivery & payment", items: [
          { q: "How quickly will you send my order?", a: ["Ready-made jackets ship within 1–2 working days. Nova Poshta takes 1–3 days, Ukrposhta 3–5 days. Within one working day of your order we call or message you to confirm the size and delivery, and once the parcel is on its way we send you the tracking number by SMS or messenger. ", L("Delivery & payment", "/delivery"), "."] },
          { q: "How much does delivery cost?", a: [`At the carrier’s rate: roughly ${SHIP_ESTIMATE_EN["np-branch"]} to a Nova Poshta branch or parcel locker, ${SHIP_ESTIMATE_EN["np-courier"]} by Nova Poshta courier, ${SHIP_ESTIMATE_EN["up-branch"]} to a Ukrposhta branch, for one jacket. For orders from ${p(FREE_SHIPPING_FROM)} delivery is on us.`] },
          { q: "How can I pay?", a: [`By card online: once your order is confirmed, we send you a payment link. Or pay on delivery: a ${p(COD_PREPAY)} prepayment by card, and the rest at the branch. The carrier charges a transfer fee at its own rate: Nova Poshta ${COD_FEE_EN.np}, Ukrposhta ${COD_FEE_EN.up}.`] },
          { q: `Why is there a ${p(COD_PREPAY)} prepayment for pay on delivery?`, a: ["So you can order a jacket and try it on at the branch. It covers shipping there and back if you don’t collect the parcel; if you do, it counts towards the price of the jacket."] },
          { q: "Do you ship outside Ukraine?", a: ["We currently ship within Ukraine. Ordering from abroad? ", L("Message us", "/contacts"), " and we’ll check the options."] },
        ],
      },
      {
        id: "returns", title: "Exchanges & returns", items: [
          { q: "Can I exchange or return a jacket?", a: ["Yes, within 14 days from the day you receive the parcel, if the jacket hasn’t been worn or washed and the tags and packaging are intact. The buyer pays for return shipping, and for shipping the new jacket when exchanging for another size. ", L("Exchanges & returns", "/returns"), "."] },
          { q: "When will I get my money back?", a: ["No later than 14 days from the day we receive the jacket back, using the same method you paid with. For card payments, how long it takes to reach your account depends on your bank."] },
          { q: "What if the jacket is faulty?", a: ["A seam coming undone, a flaw in the fabric or hardware: send us a photo. We’ll replace it, fix it or refund you, and we pay for shipping both ways."] },
        ],
      },
      {
        id: "care", title: "Embroidery & care", items: [
          { q: "Is the embroidery done by hand or by machine?", a: ["By machine, in dense satin stitch. We turn each sketch into a program for the embroidery machine, setting the direction and density of every stitch by hand, and a person watches the machine the whole time. Hand embroidery is coming later as a separate line. ", L("About the workshop", "/about"), "."] },
          { q: "How do I wash and dry an embroidered jacket?", a: ["Wash rarely, always inside out, on a delicate cycle at 30 °C, with no spin or the lowest spin speed and no bleach. Wash it on its own the first two times. Dry it on a hanger or flat, never in a tumble dryer or on a radiator. ", L("Care tips", "/care"), "."] },
          { q: "I snagged a thread. What should I do?", a: ["Don’t pull it or cut it off. Message us and we’ll tell you what to do or fix it."] },
        ],
      },
      {
        id: "custom", title: "Custom embroidery", items: [
          { q: "How long does custom embroidery take and how much does it cost?", a: ["From 21 days: a sketch in 2 days, then 2–3 weeks of embroidery. Embroidery on the back from 3 500 ₴, on the pockets or collar from 900 ₴; a TABUN jacket from 2 400 ₴. We can also embroider your own denim jacket. We’ll give you the exact price once the sketch is ready. ", L("Order custom embroidery", "/custom"), "."] },
          { q: "How do I pay for custom work, and can I return it?", a: ["50% once the sketch is approved, the rest before dispatch. A piece embroidered from your own sketch is made just for you, so it can’t be returned simply because you don’t like it. Faults are fixed the same way as for our ready-made jackets."] },
        ],
      },
      {
        id: "account", title: "Your account", items: [
          { q: "Do I need an account to order?", a: ["No, you can place an order without one. In your ", L("account", "/account"), " you’ll see your orders and tracking numbers, delivery details, favourites and cart on every device. To sign in, enter your phone number and our Telegram bot will send you a code; no SMS needed."] },
          { q: "How can I check my order status without signing in?", a: ["Enter your order number and phone number on the ", L("order tracking", "/track"), " page."] },
        ],
      },
    ];
  }
  return [
    {
      id: "sizes", title: "Розміри й посадка", items: [
        { q: "Які є розміри і як сідають куртки?", a: ["Куртки шиємо в розмірах від S до XXL. Крій — вестерн: сідає вільно, але не мішкувато. Порівняйте мірки грудей, спинки й рукава з ", L("таблицею розмірів", "/sizes"), "."] },
        { q: "Я між двома розмірами. Який обрати?", a: ["Носитимете на светр чи худі — беріть більший, хочете, щоб сиділа по фігурі, — менший. Модель «Шерпа» з утеплювачем всередині тісніша на пів розміру. Не впевнені — напишіть зріст, вагу й мірку грудей на сторінці ", L("контактів", "/contacts"), "."] },
      ],
    },
    {
      id: "delivery", title: "Доставка й оплата", items: [
        { q: "Як швидко відправите замовлення?", a: ["Готові куртки відправляємо за 1–2 робочі дні. Нова пошта везе 1–3 дні, Укрпошта — 3–5 днів. Протягом робочого дня після замовлення телефонуємо або пишемо, щоб підтвердити розмір і доставку, а після відправки надсилаємо номер накладної в SMS або месенджер. Докладно — ", L("Доставка та оплата", "/delivery"), "."] },
        { q: "Скільки коштує доставка?", a: [`За тарифом перевізника, орієнтовно для однієї куртки: Нова пошта до відділення чи поштомата ${SHIP_ESTIMATE["np-branch"]}, курʼєром ${SHIP_ESTIMATE["np-courier"]}, Укрпошта ${SHIP_ESTIMATE["up-branch"]}. Для замовлень від ${p(FREE_SHIPPING_FROM)} доставку оплачуємо ми.`] },
        { q: "Як можна оплатити?", a: [`Карткою онлайн — після підтвердження замовлення надішлемо посилання на оплату. Або при отриманні — передоплата ${p(COD_PREPAY)} на картку, решту сплачуєте у відділенні. Комісія за переказ — за тарифом перевізника: Нова пошта ${COD_FEE.np}, Укрпошта ${COD_FEE.up}.`] },
        { q: `Навіщо передоплата ${p(COD_PREPAY)} при оплаті на пошті?`, a: ["Щоб куртку можна було замовити й поміряти у відділенні. Вона покриває доставку туди й назад, якщо посилку не заберете; якщо заберете — враховуємо її в ціні куртки."] },
        { q: "Чи доставляєте за кордон?", a: ["Міжнародну доставку готуємо: відправлення «Укрпоштою» та магазин на Etsy. Поки що ", L("напишіть нам", "/contacts"), " — порахуємо доставку у вашу країну індивідуально."] },
      ],
    },
    {
      id: "returns", title: "Обмін і повернення", items: [
        { q: "Чи можна обміняти або повернути куртку?", a: ["Так, протягом 14 днів з дня отримання посилки, якщо куртку не носили й не прали, а бирки та упаковку збережено. Доставку назад оплачує покупець; під час обміну на інший розмір доставку нової куртки теж оплачує покупець. Докладно — ", L("Обмін і повернення", "/returns"), "."] },
        { q: "Коли повернуть гроші?", a: ["Не пізніше ніж за 14 днів з дня, коли отримаємо куртку назад, — тим самим способом, яким ви платили. За карткової оплати строк зарахування залежить від банку."] },
        { q: "Що робити, якщо є брак?", a: ["Розпущений шов, дефект тканини чи фурнітури — надішліть фото. Замінимо, виправимо або повернемо гроші, доставку в обидва боки оплачуємо ми."] },
      ],
    },
    {
      id: "care", title: "Вишивка й догляд", items: [
        { q: "Вишивка ручна чи машинна?", a: ["Машинна, щільною гладдю. Кожен ескіз переводимо в програму для вишивальної машини — напрям і щільність кожного стібка задаємо вручну, а за машиною весь час стежить людина. Ручна вишивка зʼявиться пізніше окремою лінійкою. Докладно — ", L("Про майстерню", "/about"), "."] },
        { q: "Як прати й сушити куртку з вишивкою?", a: ["Рідко, тільки навиворіт, на делікатному режимі при 30 °C, без віджиму або на мінімальних обертах і без відбілювачів. Перші два прання — окремо. Сушіть на плічках або на горизонтальній поверхні, не в сушильній машині й не на батареї. Усі поради — ", L("Догляд за вишивкою", "/care"), "."] },
        { q: "Зачепилася нитка. Що робити?", a: ["Не тягніть і не обрізайте — напишіть нам, підкажемо або полагодимо."] },
      ],
    },
    {
      id: "custom", title: "Вишивка на замовлення", items: [
        { q: "Скільки триває і коштує вишивка на замовлення?", a: ["Від 21 дня: ескіз за 2 дні, потім 2–3 тижні вишивки. Вишивка на спинці — від 3 500 ₴, на кишенях або комірі — від 900 ₴, куртка TABUN — від 2 400 ₴. Можемо вишити й на вашій джинсовці. Точну ціну назвемо після ескізу. ", L("Замовити вишивку", "/custom"), "."] },
        { q: "Як оплатити вишивку на замовлення і чи можна її повернути?", a: ["50 % після погодження ескізу, решта перед відправкою. Річ, вишиту за вашим ескізом, ми робимо тільки для вас, тому її не можна повернути, якщо вона просто не сподобалася. Брак виправляємо так само, як і для готових курток."] },
      ],
    },
    {
      id: "account", title: "Кабінет", items: [
        { q: "Чи потрібен кабінет, щоб замовити?", a: ["Ні, замовлення можна оформити й без нього. У ", L("кабінеті", "/account"), " видно ваші замовлення й ТТН, дані для доставки, обране й кошик — на всіх пристроях. Для входу вкажіть номер телефону, і наш бот надішле код у Telegram; SMS не потрібні."] },
        { q: "Як дізнатися статус замовлення без входу?", a: ["Введіть номер замовлення й телефон на сторінці ", L("відстеження замовлення", "/track"), "."] },
      ],
    },
  ];
}

const META = {
  uk: { title: "Часті питання", description: "Відповіді про розміри, доставку й оплату, обмін і повернення, догляд за вишивкою, вишивку на замовлення й кабінет покупця TABUN." },
  en: { title: "FAQ", description: "Answers about sizes, delivery and payment, exchanges and returns, caring for embroidery, custom embroidery and your TABUN account." },
};

export async function generateMetadata({ params }: P) {
  const lang = asLang((await params).lang);
  return { title: META[lang].title, description: META[lang].description };
}

const plain = (a: Part[]) => a.map((x) => (typeof x === "string" ? x : x.text)).join("");

// Плавне розкриття: ::details-content анімує висоту там, де браузер це вміє (interpolate-size); інакше відкривається миттєво.
const DETAILS =
  "group border-b border-line [interpolate-size:allow-keywords] " +
  "[&::details-content]:h-0 [&::details-content]:overflow-hidden [&::details-content]:transition-[height,content-visibility] [&::details-content]:duration-300 [&::details-content]:ease-out [&::details-content]:[transition-behavior:allow-discrete] " +
  "[&[open]::details-content]:h-auto motion-reduce:[&::details-content]:transition-none";

export default async function Faq({ params }: P) {
  const lang = asLang((await params).lang);
  const en = lang === "en";
  const data = groups(lang);
  const ld = {
    "@context": "https://schema.org",
    "@type": "FAQPage",
    inLanguage: en ? "en" : "uk",
    mainEntity: data.flatMap((g) => g.items.map((i) => ({ "@type": "Question", name: i.q, acceptedAnswer: { "@type": "Answer", text: plain(i.a) } }))),
  };
  return (
    <>
    <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(ld).replace(/</g, "\\u003c") }} />
    <InfoPage
      lang={lang}
      title={en ? "Frequently asked questions" : "Часті питання"}
      crumb={en ? "FAQ" : "Часті питання"}
      lead={en ? "Short answers about sizes, delivery, returns and embroidery. The details are on the pages we link to." : "Коротко про розміри, доставку, повернення й вишивку. Подробиці — на сторінках за посиланнями."}
      toc={data.map((g) => ({ id: g.id, title: g.title }))}
    >
      {data.map((g) => (
        <Section key={g.id} id={g.id} title={g.title}>
          <div className="border-t border-line">
            {g.items.map((i) => (
              <details key={i.q} className={DETAILS}>
                <summary className="flex cursor-pointer list-none items-start justify-between gap-4 py-4 text-fg [&::-webkit-details-marker]:hidden focus-visible:rounded-xs focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus">
                  <span className="body-m font-semibold">{i.q}</span>
                  <Icon name="chevronDown" size={18} className="mt-1 shrink-0 text-fg-subtle transition-transform duration-300 group-open:rotate-180 motion-reduce:transition-none" />
                </summary>
                <p className="pb-5 pr-8">
                  {i.a.map((x, k) => (typeof x === "string" ? x : <Link key={k} href={lhref(lang, x.href)}>{x.text}</Link>))}
                </p>
              </details>
            ))}
          </div>
        </Section>
      ))}
      <p className="note">
        {en ? "Didn’t find an answer? " : "Не знайшли відповіді? "}
        <Link href={lhref(lang, "/contacts")}>{en ? "Message us" : "Напишіть нам"}</Link>
        .
      </p>
    </InfoPage>
    </>
  );
}
