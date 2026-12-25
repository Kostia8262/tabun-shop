// Часті питання TABUN: дані для сторінки /faq, її FAQPage у JSON-LD і блоків «часті питання» на інших сторінках.
// featured — шість питань, що знімають сумніви перед покупкою (розмір, строки, доставка, передоплата, повернення, вишивка):
// їх показуємо поза /faq (головна, картка товару, кошик) через featuredFaq().
import { COD_FEE, COD_FEE_EN, COD_PREPAY, FREE_SHIPPING_FROM, PRODUCTS, SHIP_ESTIMATE, SHIP_ESTIMATE_EN, denimLabel, formatPrice, type DenimKey } from "./catalog";
import type { Lang } from "./i18n";

// Відповідь — шматки тексту й посилань: з них збираємо і розмітку, і текст для FAQPage у JSON-LD.
// Кожен факт узято з наявних сторінок сайту (delivery, returns, sizes, care, custom, about, account) і констант catalog.ts.
export type Part = string | { text: string; href: string };
export type QA = { q: string; a: Part[]; featured?: boolean };
export type Group = { id: string; title: string; items: QA[] };

const L = (text: string, href: string): Part => ({ text, href });

export function faqGroups(lang: Lang): Group[] {
  const p = formatPrice;
  if (lang === "en") {
    return [
      {
        id: "sizes", title: "Sizes & fit", items: [
          { q: "What sizes do you have and how do the jackets fit?", a: ["Our jackets come in sizes S to XXL. They have a western cut with a relaxed fit, without being baggy. Compare your chest, back length and sleeve measurements with the ", L("size guide", "/sizes"), "."] },
          { featured: true, q: "I’m between two sizes. Which one should I choose?", a: ["Planning to wear it over a jumper or hoodie, size up; want a closer fit, size down. The insulated “Sherpa” style runs half a size smaller. Still unsure? Send us your height, weight and chest measurement via the ", L("contacts", "/contacts"), " page."] },
        ],
      },
      {
        id: "delivery", title: "Delivery & payment", items: [
          { featured: true, q: "How quickly will you send my order?", a: ["Ready-made jackets ship within 1–2 working days. Nova Poshta takes 1–3 days, Ukrposhta 3–5 days. Within one working day of your order we call or message you to confirm the size and delivery, and once the parcel is on its way we send you the tracking number by SMS or messenger. ", L("Delivery & payment", "/delivery"), "."] },
          { featured: true, q: "How much does delivery cost?", a: [`At the carrier’s rate: roughly ${SHIP_ESTIMATE_EN["np-branch"]} to a Nova Poshta branch or parcel locker, ${SHIP_ESTIMATE_EN["np-courier"]} by Nova Poshta courier, ${SHIP_ESTIMATE_EN["up-branch"]} to a Ukrposhta branch, for one jacket. For orders from ${p(FREE_SHIPPING_FROM)} delivery is on us.`] },
          { q: "How can I pay?", a: [`By card online, right after you place the order: plata by mono or WayForPay, any card, Apple Pay or Google Pay. Or pay on delivery: a ${p(COD_PREPAY)} prepayment by card, and the rest at the branch. The carrier charges a transfer fee at its own rate: Nova Poshta ${COD_FEE_EN.np}, Ukrposhta ${COD_FEE_EN.up}.`] },
          { featured: true, q: `Why is there a ${p(COD_PREPAY)} prepayment for pay on delivery?`, a: ["So you can order a jacket and try it on at the branch. It covers shipping there and back if you don’t collect the parcel; if you do, it counts towards the price of the jacket."] },
          { q: "Do you ship outside Ukraine?", a: ["Ordering from abroad? ", L("Message us", "/contacts"), " and we’ll find a way."] },
        ],
      },
      {
        id: "returns", title: "Exchanges & returns", items: [
          { featured: true, q: "Can I exchange or return a jacket?", a: ["Yes, within 14 days from the day you receive the parcel, if the jacket hasn’t been worn or washed and the tags and packaging are intact. The buyer pays for return shipping, and for shipping the new jacket when exchanging for another size. ", L("Exchanges & returns", "/returns"), "."] },
          { q: "When will I get my money back?", a: ["No later than 14 days from the day we receive the jacket back, using the same method you paid with. For card payments, how long it takes to reach your account depends on your bank."] },
          { q: "What if the jacket is faulty?", a: ["A seam coming undone, a flaw in the fabric or hardware: send us a photo. We’ll replace it, fix it or refund you, and we pay for shipping both ways."] },
        ],
      },
      {
        id: "care", title: "Embroidery & care", items: [
          { featured: true, q: "Is the embroidery done by hand or by machine?", a: ["By machine, in dense satin stitch. We turn each sketch into a program for the embroidery machine, setting the direction and density of every stitch by hand, and a person watches the machine the whole time. Hand embroidery is coming later as a separate line. ", L("About the workshop", "/about"), "."] },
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
        { featured: true, q: "Я між двома розмірами. Який обрати?", a: ["Носитимете на светр чи худі — беріть більший, хочете, щоб сиділа по фігурі, — менший. Модель «Шерпа» з утеплювачем всередині тісніша на пів розміру. Не впевнені — напишіть зріст, вагу й мірку грудей на сторінці ", L("контактів", "/contacts"), "."] },
      ],
    },
    {
      id: "delivery", title: "Доставка й оплата", items: [
        { featured: true, q: "Як швидко відправите замовлення?", a: ["Готові куртки відправляємо за 1–2 робочі дні. Нова пошта везе 1–3 дні, Укрпошта — 3–5 днів. Протягом робочого дня після замовлення телефонуємо або пишемо, щоб підтвердити розмір і доставку, а після відправки надсилаємо номер накладної в SMS або месенджер. Докладно — ", L("Доставка та оплата", "/delivery"), "."] },
        { featured: true, q: "Скільки коштує доставка?", a: [`За тарифом перевізника, орієнтовно для однієї куртки: Нова пошта до відділення чи поштомата ${SHIP_ESTIMATE["np-branch"]}, курʼєром ${SHIP_ESTIMATE["np-courier"]}, Укрпошта ${SHIP_ESTIMATE["up-branch"]}. Для замовлень від ${p(FREE_SHIPPING_FROM)} доставку оплачуємо ми.`] },
        { q: "Як можна оплатити?", a: [`Карткою онлайн — одразу після оформлення: plata by mono або WayForPay, будь-якою карткою, Apple Pay чи Google Pay. Або при отриманні — передоплата ${p(COD_PREPAY)} на картку, решту сплачуєте у відділенні. Комісія за переказ — за тарифом перевізника: Нова пошта ${COD_FEE.np}, Укрпошта ${COD_FEE.up}.`] },
        { featured: true, q: `Навіщо передоплата ${p(COD_PREPAY)} при оплаті на пошті?`, a: ["Щоб куртку можна було замовити й поміряти у відділенні. Вона покриває доставку туди й назад, якщо посилку не заберете; якщо заберете — враховуємо її в ціні куртки."] },
        { q: "Чи доставляєте за кордон?", a: ["Замовлення з-за кордону — ", L("напишіть нам", "/contacts"), ", підберемо спосіб."] },
      ],
    },
    {
      id: "returns", title: "Обмін і повернення", items: [
        { featured: true, q: "Чи можна обміняти або повернути куртку?", a: ["Так, протягом 14 днів з дня отримання посилки, якщо куртку не носили й не прали, а бирки та упаковку збережено. Доставку назад оплачує покупець; під час обміну на інший розмір доставку нової куртки теж оплачує покупець. Докладно — ", L("Обмін і повернення", "/returns"), "."] },
        { q: "Коли повернуть гроші?", a: ["Не пізніше ніж за 14 днів з дня, коли отримаємо куртку назад, — тим самим способом, яким ви платили. За карткової оплати строк зарахування залежить від банку."] },
        { q: "Що робити, якщо є брак?", a: ["Розпущений шов, дефект тканини чи фурнітури — надішліть фото. Замінимо, виправимо або повернемо гроші, доставку в обидва боки оплачуємо ми."] },
      ],
    },
    {
      id: "care", title: "Вишивка й догляд", items: [
        { featured: true, q: "Вишивка ручна чи машинна?", a: ["Машинна, щільною гладдю. Кожен ескіз переводимо в програму для вишивальної машини — напрям і щільність кожного стібка задаємо вручну, а за машиною весь час стежить людина. Ручна вишивка зʼявиться пізніше окремою лінійкою. Докладно — ", L("Про майстерню", "/about"), "."] },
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

/** Шість ключових питань (featured) у порядку сторінки /faq. */
export function featuredFaq(lang: Lang): QA[] {
  return faqGroups(lang).flatMap((g) => g.items.filter((i) => i.featured));
}

/**
 * Питання під каталогом — про вибір між моделями, деніми й розмірами. Їх немає на /faq, тому FAQPage у JSON-LD
 * каталогу нічого не дублює. Факти — з описів товарів (catalog.ts), сторінок sizes і custom.
 */
export function catalogFaq(lang: Lang): QA[] {
  const denims = [...new Set(PRODUCTS.map((p) => p.denim))] as DenimKey[];
  const colours = denims.map((d) => denimLabel(d, lang).toLowerCase()).join(", ");
  if (lang === "en") {
    return [
      { q: "What’s the difference between the Classic, Cropped and Sherpa styles?", a: ["Classic is a western-cut denim jacket with a yoke and metal buttons. Cropped is the same jacket cut to the waist. Sherpa is insulated, with a sherpa lining and collar, for the cold months; it’s half a size snugger. Use the “Style” filter to see each one."] },
      { q: "What denim are the jackets made from?", a: [`12 oz denim, 100% cotton. Colours in the collection right now: ${colours}. Use the “Denim colour” filter to pick one.`] },
      { q: "My size is out of stock. What can I do?", a: ["Open the jacket and tap your size: we’ll take your phone number or email and let you know as soon as it’s back. Restocked sizes show up under the “Back in stock” filter."] },
      { q: "How do I choose my size?", a: ["Compare your chest measurement with the ", L("size guide", "/sizes"), ". Planning to wear it over a jumper or hoodie, size up. The Sherpa style is half a size snugger."] },
      { q: "Can I get this embroidery on a different jacket?", a: ["Yes, we take custom orders from 21 days, on a TABUN jacket or your own denim jacket. ", L("Custom embroidery", "/custom"), "."] },
    ];
  }
  return [
    { q: "Чим відрізняються моделі «Класична», «Укорочена» і «Шерпа»?", a: ["Класична — джинсова куртка вестерн-крою з кокеткою та металевими кнопками. Укорочена — та сама куртка, але до талії. Шерпа — утеплена, з хутряною підкладкою й комірцем, на холодні місяці; вона тісніша на пів розміру. Фільтр «Модель» покаже кожну окремо."] },
    { q: "З якого деніму куртки?", a: [`Денім 12 oz, 100% бавовна. Кольори в колекції зараз: ${colours}. Обрати колір допоможе фільтр «Колір деніму».`] },
    { q: "Мого розміру немає. Що робити?", a: ["Відкрийте куртку й натисніть на свій розмір: залиште телефон або email, і ми напишемо, щойно він з’явиться. Розміри, що повернулися на склад, видно у фільтрі «Знову в наявності»."] },
    { q: "Як обрати розмір?", a: ["Порівняйте обхват грудей із ", L("таблицею розмірів", "/sizes"), ". Носитимете на светр чи худі — беріть більший. Модель «Шерпа» тісніша на пів розміру."] },
    { q: "Чи можна таку вишивку на іншу куртку?", a: ["Так, вишиваємо на замовлення від 21 дня — на куртці TABUN або на вашій джинсовці. ", L("Вишивка на замовлення", "/custom"), "."] },
  ];
}

/** Відповідь як простий текст — для JSON-LD (FAQPage). */
export const faqPlain = (a: Part[]) => a.map((x) => (typeof x === "string" ? x : x.text)).join("");
