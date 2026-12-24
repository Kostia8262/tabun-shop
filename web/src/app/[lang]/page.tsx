import Link from "next/link";
import {
  COD_PREPAY, FREE_SHIPPING_FROM, PRODUCTS, RETURN_DAYS, SIZE_TABLE, SIZES,
  formatPrice, getProduct, motifLabel, ptext, type MotifKey,
} from "@/lib/catalog";
import { featuredFaq, type Part } from "@/lib/faq";
import { asLang, lhref, type Lang } from "@/lib/i18n";
import { ProductImage } from "@/components/ProductCard";
import { FreshGrid } from "@/components/LiveGrid";
import { HeroSlider } from "@/components/HeroSlider";
import { activeHeroSlides } from "@/lib/hero";
import { Icon } from "@/components/Icon";
import { JacketArt } from "@/components/JacketArt";
import { SectionHeader } from "@/components/SectionHeader";
import { Accordion } from "@/components/Accordion";
import { SubscribeForm } from "@/components/SubscribeForm";

// Головна — воронка: hero → мотив → новинки → розмір і доставка → як вишиваємо → на замовлення → відгуки → питання → підписка.
// Усі числа — з констант catalog.ts і текстів сторінок sizes / delivery / returns / custom / faq.ts, щоб головна не розходилась із ними.

const price = formatPrice;
const sizeRange = `${SIZES[0]}–${SIZES[SIZES.length - 1]}`;
// Перший і останній рядок таблиці розмірів: розмір, UA, обхват грудей.
const SIZE_ROWS = [SIZE_TABLE[0], SIZE_TABLE[SIZE_TABLE.length - 1]];

const ukModels = (n: number) => {
  const d = n % 10, h = n % 100;
  if (d === 1 && h !== 11) return `${n} модель`;
  if (d >= 2 && d <= 4 && (h < 12 || h > 14)) return `${n} моделі`;
  return `${n} моделей`;
};

const T = {
  uk: {
    badge: "Вишивка гладдю",
    h1: "Джинсові куртки з вишивкою",
    lead: "Коні, вовки, птахи й гори — готові моделі S–XXL зі щільною вишивкою гладдю. Відправка за 1–2 дні.",
    trust: `Безкоштовна доставка від ${price(FREE_SHIPPING_FROM)} · Обмін ${RETURN_DAYS} днів · Оплата при отриманні`,
    toCatalog: "Перейти в каталог",
    custom: "Вишивка на замовлення",
    fresh: "Нові вишивки",
    pickMotif: "Обери свій мотив",
    motifsHint: "Гортайте вбік — чотири мотиви",
    models: ukModels,
    sureTitle: "Розмір і доставка без сюрпризів",
    sizesTitle: `Розміри ${sizeRange}`,
    sizeHead: ["Розмір", "UA", "Груди, см"],
    sizesTip: "Між двома розмірами? Носитимете на светр чи худі — беріть більший.",
    sizesLink: "Таблиця розмірів",
    shipTitle: "Відправка за 1–2 дні",
    ship: `Нова пошта довезе за 1–3 дні, Укрпошта — за 3–5 днів. Для замовлень від ${price(FREE_SHIPPING_FROM)} доставку оплачуємо ми.`,
    shipLink: "Доставка та оплата",
    codTitle: "Оплата при отриманні",
    cod: `Передоплата ${price(COD_PREPAY)} — щоб куртку можна було поміряти у відділенні: вона покриває доставку туди й назад, якщо посилку не заберете, а якщо заберете — враховуємо її в ціні.`,
    returns: `Обмін і повернення — ${RETURN_DAYS} днів з дня отримання, якщо куртку не носили й не прали.`,
    codLink: "Обмін і повернення",
    howLabel: "Як ми вишиваємо",
    howTitle: "Як народжується вишивка",
    steps: [
      ["01", "Ескіз", "Малюємо візерунок під конкретну куртку: розмір спинки, кишені, комір."],
      ["02", "Нитки", "Підбираємо до 20 відтінків на одну вишивку й переносимо малюнок на денім."],
      ["03", "Вишивка", "Вишиваємо гладдю на машині за нашою програмою, людина стежить за кожним проходом."],
      ["04", "Перевірка", "Закріплюємо шви з виворіту, перевіряємо кожен стібок і пакуємо."],
    ],
    customLabel: "Вишивка на замовлення",
    customTitle: "Ваш кінь, пес чи рідні гори — на вашій куртці",
    customLead: "Вишиємо за фото чи ескізом. Точну ціну назвемо після ескізу.",
    customPoints: [
      ["Від 21 дня", "Ескіз за 2 дні, потім 2–3 тижні вишивки. Показуємо фото процесу."],
      ["Спинка — від 3 500 ₴", "На кишенях або комірі — від 900 ₴."],
      ["На новій TABUN або на вашій", "Куртка TABUN — від 2 400 ₴. Можемо вишити й на вашій джинсовці."],
      ["50 % після ескізу", "Решту — перед відправкою."],
    ],
    customCta: "Замовити ескіз",
    reviewsTitle: "Що кажуть власники",
    reviews: [
      { text: "Ношу третій сезон — жодна нитка не вилізла. Вовки на спині як живі.", who: "Андрій, Львів", what: "Куртка «Сірий вовк»" },
      { text: "Взяла «Мустанг» у розмірі M — сіла ідеально. На вулиці питають, де купила.", who: "Олена, Київ", what: "Джинсова куртка «Мустанг»" },
      { text: "Подарувала чоловікові на річницю. Він не знімає її навіть удома.", who: "Марта, Одеса", what: "Куртка «Біг табуна»" },
    ],
    reviewsNote: "Відгуки-приклади для тестового стенду — замінимо справжніми перед запуском.",
    q: ["«", "»"],
    faqTitle: "Перед покупкою питають",
    faqLead: "Розмір, строки, доставка, передоплата, повернення й вишивка — коротко. Подробиці — за посиланнями у відповідях.",
    faqAll: "Усі питання",
    subTitle: "Нові вишивки — першими",
    subLead: "Раз на місяць: свіжі куртки й історії створення.",
  },
  en: {
    badge: "Satin-stitch embroidery",
    h1: "Embroidered denim jackets",
    lead: "Horses, wolves, birds and mountains — ready-to-wear jackets in S–XXL with dense satin-stitch embroidery. Dispatched in 1–2 days.",
    trust: `Free delivery over ${price(FREE_SHIPPING_FROM)} · ${RETURN_DAYS}-day exchanges · Pay on delivery`,
    toCatalog: "Shop the catalogue",
    custom: "Custom embroidery",
    fresh: "New embroidery",
    pickMotif: "Pick your motif",
    motifsHint: "Swipe to see all four motifs",
    models: (n: number) => `${n} ${n === 1 ? "style" : "styles"}`,
    sureTitle: "Sizing and delivery, no surprises",
    sizesTitle: `Sizes ${sizeRange}`,
    sizeHead: ["Size", "UA", "Chest, cm"],
    sizesTip: "Between two sizes? Planning to wear it over a jumper or hoodie — size up.",
    sizesLink: "Size guide",
    shipTitle: "Ships in 1–2 days",
    ship: `Nova Poshta takes 1–3 days, Ukrposhta 3–5 days. For orders from ${price(FREE_SHIPPING_FROM)} delivery is on us.`,
    shipLink: "Delivery & payment",
    codTitle: "Pay on delivery",
    cod: `A ${price(COD_PREPAY)} prepayment, so you can try the jacket on at the branch: it covers shipping there and back if you don’t collect the parcel; if you do, it counts towards the price.`,
    returns: `Exchanges and returns within ${RETURN_DAYS} days of receiving the parcel, if the jacket hasn’t been worn or washed.`,
    codLink: "Exchanges & returns",
    howLabel: "How we embroider",
    howTitle: "How the embroidery is made",
    steps: [
      ["01", "Sketch", "We draw the design for a specific jacket: the size of the back, the pockets, the collar."],
      ["02", "Thread", "We pick up to 20 shades for one piece and transfer the drawing onto the denim."],
      ["03", "Embroidery", "The machine stitches the satin stitch from our own program, with a person watching every pass."],
      ["04", "Check", "We secure the stitches on the inside, check every one and pack the jacket."],
    ],
    customLabel: "Custom embroidery",
    customTitle: "Your horse, your dog or your home hills — on your jacket",
    customLead: "We embroider from your photo or sketch. We’ll give you the exact price once the sketch is ready.",
    customPoints: [
      ["From 21 days", "A sketch in 2 days, then 2–3 weeks of embroidery. We’ll send you photos as we go."],
      ["Back from 3 500 ₴", "On the pockets or collar from 900 ₴."],
      ["On a new TABUN or your own", "A TABUN jacket from 2 400 ₴. We can also embroider your own denim jacket."],
      ["50% once the sketch is approved", "The rest before dispatch."],
    ],
    customCta: "Order a sketch",
    reviewsTitle: "What owners say",
    reviews: [
      { text: "Third season wearing it and not a single thread has come loose. The wolves on the back look alive.", who: "Andrii, Lviv", what: "“Grey Wolf” jacket" },
      { text: "Got the “Mustang” in M and it fits perfectly. People stop me in the street to ask where it’s from.", who: "Olena, Kyiv", what: "“Mustang” denim jacket" },
      { text: "I gave it to my husband for our anniversary. He won’t take it off, even at home.", who: "Marta, Odesa", what: "“Herd on the Run” jacket" },
    ],
    reviewsNote: "Sample reviews for the test site — we’ll replace them with real ones before launch.",
    q: ["“", "”"],
    faqTitle: "Before you buy",
    faqLead: "Size, timing, delivery, prepayment, returns and the embroidery itself, in short. The details are behind the links in the answers.",
    faqAll: "All questions",
    subTitle: "Be first to see new designs",
    subLead: "Once a month: new jackets and the stories behind them.",
  },
};

// Відповідь FAQ — як на /faq: текст і посилання; вигляд посилань дає .prose-ws.
const answer = (a: Part[], lang: Lang) => a.map((x, k) => (typeof x === "string" ? x : <Link key={k} href={lhref(lang, x.href)}>{x.text}</Link>));

// Слайди головного блоку з адмінки читаються з бази. Правка в адмінці перебудовує сторінку сама (revalidatePath);
// revalidate — на випадок свіжої викатки: збірка бачить порожню базу, і за хвилину сторінка підтягне слайди з робочої.
export const revalidate = 60;

export default async function Home({ params }: { params: Promise<{ lang: string }> }) {
  const lang = asLang((await params).lang);
  const t = T[lang];
  const h = (p: string) => lhref(lang, p);
  const hero = getProduct("kvitkovyi-kin")!;
  // Слайдер головного блоку: 5 курток різних мотивів, перша — з фото і 3D.
  const heroSlides = ["kvitkovyi-kin", "mustang", "siryi-vovk", "berkut", "lys"].filter((s) => getProduct(s));
  const uploaded = activeHeroSlides(lang); // порожньо — показуємо ці 5 курток
  const motifs: MotifKey[] = ["koni", "vovky", "ptakhy", "hory"];
  const faq = featuredFaq(lang);

  const sure = [
    {
      icon: "ruler", title: t.sizesTitle, href: "/sizes", link: t.sizesLink,
      body: (
        <>
          <table className="body-s w-full tabular-nums">
            <thead>
              <tr className="caption text-fg-subtle">
                {t.sizeHead.map((c) => <th key={c} scope="col" className="pb-2 text-left font-medium">{c}</th>)}
              </tr>
            </thead>
            <tbody>
              {SIZE_ROWS.map(([s, ua, chest]) => (
                <tr key={s} className="border-t border-line">
                  <th scope="row" className="py-2 text-left font-semibold">{s}</th>
                  <td className="py-2">{ua}</td>
                  <td className="py-2">{chest}</td>
                </tr>
              ))}
            </tbody>
          </table>
          <p className="body-s mt-4 text-fg-muted">{t.sizesTip}</p>
        </>
      ),
    },
    { icon: "truck", title: t.shipTitle, href: "/delivery", link: t.shipLink, body: <p className="body-s text-fg-muted">{t.ship}</p> },
    {
      icon: "card", title: t.codTitle, href: "/returns", link: t.codLink,
      body: (
        <>
          <p className="body-s text-fg-muted">{t.cod}</p>
          <p className="body-s mt-3 text-fg-muted">{t.returns}</p>
        </>
      ),
    },
  ];

  return (
    <>
      {/* 1. Hero. Телефон: фото зверху обмеженої висоти, щоб у 812 px вмістились куртка, H1 і головна кнопка. Десктоп — як було. */}
      <section className="grid lg:grid-cols-2">
        <div className="container-ws flex flex-col justify-center pt-6 pb-12 lg:justify-start lg:pt-20 lg:pb-20 lg:pr-12 lg:pl-[calc(var(--ws-page-margin)+3rem)] xl:pt-24 xl:pl-[calc(var(--ws-page-margin)+6rem)]">
          <span className="hero-in hero-in-1 label-s mb-5 w-fit rounded-xs bg-accent-soft px-2 py-1.5 text-accent max-sm:hidden">{t.badge}</span>
          <h1 className="hero-in hero-in-2 h1 max-w-(--measure-s) lg:text-[52px] xl:text-[56px]">{t.h1}</h1>
          <p className="hero-in hero-in-3 body-l mt-3 max-w-(--measure-s) text-fg-muted lg:mt-5 lg:text-base">{t.lead}</p>
          <p className="hero-in hero-in-3 caption mt-3 max-w-(--measure-s) text-fg-muted max-sm:hidden lg:mt-3">{t.trust}</p>
          <div className="hero-in hero-in-4 mt-5 flex flex-wrap items-center gap-x-6 gap-y-3 lg:mt-7 lg:gap-3">
            <Link href={h("/catalog")} className="btn btn-primary btn-l max-sm:w-full">{t.toCatalog}</Link>
            <Link href={h("/custom")} className="btn btn-secondary btn-l max-lg:hidden">{t.custom}</Link>
            <Link href={h("/custom")} className="link-arrow lg:hidden">{t.custom} <Icon name="arrowRight" size={14} /></Link>
          </div>
          {/* Телефон: рядок довіри під кнопкою, щоб кнопка вмістилась у перший екран */}
          <p className="hero-in hero-in-4 caption mt-4 text-fg-muted sm:hidden">{t.trust}</p>
        </div>
        <HeroSlider slugs={heroSlides} slides={uploaded} className="hero-img-in order-first h-64 sm:h-96 lg:order-none lg:h-auto lg:min-h-[600px]" />
      </section>

      {/* 2. Мотиви. Телефон: горизонтальна стрічка зі snap, наступну плитку видно на чверть; від sm — сітка. */}
      <section className="bg-surface section-y" aria-labelledby="home-motifs">
        <div className="container-ws">
          <SectionHeader lang={lang} id="home-motifs" title={t.pickMotif} href="/catalog" className="fade-up mb-3 sm:mb-8" />
          <p id="home-motifs-hint" className="caption mb-5 text-fg-subtle sm:hidden">{t.motifsHint}</p>
          <ul
            aria-describedby="home-motifs-hint"
            className="-mx-4 flex snap-x snap-mandatory scroll-px-4 gap-4 overflow-x-auto px-4 pb-2 no-scrollbar sm:mx-0 sm:grid sm:snap-none sm:grid-cols-2 sm:overflow-visible sm:px-0 sm:pb-0 lg:grid-cols-4 lg:gap-6"
          >
            {motifs.map((m) => {
              const p = PRODUCTS.find((x) => x.motif === m && !x.images)!;
              const n = PRODUCTS.filter((x) => x.motif === m).length;
              return (
                <li key={m} className="fade-up w-3/4 shrink-0 snap-start sm:w-auto">
                  <Link href={h(`/catalog?motif=${m}`)} className="press group block">
                    <div className="aspect-[4/5] overflow-hidden rounded-s">
                      <JacketArt product={p} lang={lang} className="h-full w-full transition-[scale] duration-500 ease-[var(--ease-out)] group-hover:scale-[1.04]" />
                    </div>
                    <div className="mt-3 flex items-baseline justify-between gap-3">
                      <span className="h4">{motifLabel(m, lang)}</span>
                      <span className="caption shrink-0 text-fg-subtle">{t.models(n)}</span>
                    </div>
                  </Link>
                </li>
              );
            })}
          </ul>
        </div>
      </section>

      {/* 3. Новинки. */}
      <section className="container-ws section-y" aria-labelledby="home-fresh">
        <SectionHeader lang={lang} id="home-fresh" title={t.fresh} href="/catalog?sort=new" className="fade-up mb-8" />
        {/* Клієнтський блок: новинки — за мітками з адмінки (/api/stock), а не за isNew на момент збірки. */}
        <FreshGrid />
      </section>

      {/* 4. Розмір, доставка, оплата — знімаємо сумніви одразу після товарів. На головній замість <Benefits />. */}
      <section className="bg-surface section-y" aria-labelledby="home-sure">
        <div className="container-ws">
          <SectionHeader lang={lang} id="home-sure" title={t.sureTitle} className="fade-up mb-8" />
          <ul className="grid gap-4 md:grid-cols-3 lg:gap-6">
            {sure.map((c) => (
              <li key={c.href} className="fade-up flex flex-col rounded-m border border-line bg-bg p-6">
                <span className="grid h-10 w-10 place-items-center rounded-full bg-accent-soft text-accent">
                  <Icon name={c.icon} size={18} />
                </span>
                <h3 className="h4 mt-5">{c.title}</h3>
                <div className="mt-3 flex-1">{c.body}</div>
                <Link href={h(c.href)} className="link-arrow mt-6 w-fit">{c.link} <Icon name="arrowRight" size={14} /></Link>
              </li>
            ))}
          </ul>
        </div>
      </section>

      {/* 5. Як народжується вишивка. */}
      <section className="bg-surface-alt section-y" id="how">
        <div className="container-ws grid items-center gap-10 lg:grid-cols-2">
          <div className="fade-up aspect-square overflow-hidden rounded-m bg-surface">
            <ProductImage product={hero} index={1} />
          </div>
          <div>
            <div className="fade-up">
              <p className="label-s text-accent">{t.howLabel}</p>
              <h2 className="h2 mt-4">{t.howTitle}</h2>
            </div>
            <div className="mt-10 grid gap-8 sm:grid-cols-2">
              {t.steps.map(([n, title, d]) => (
                <div key={n} className="fade-up border-t border-line-strong pt-4">
                  <p className="h3 text-accent">{n}</p>
                  <p className="body-s mt-2 font-semibold">{title}</p>
                  <p className="body-s mt-1 text-fg-muted">{d}</p>
                </div>
              ))}
            </div>
          </div>
        </div>
      </section>

      {/* 6. Вишивка на замовлення — друга воронка. Тезиси — дослівно з /custom і faq.ts. */}
      <section className="bg-primary section-y text-on-primary" aria-labelledby="home-custom">
        <div className="container-ws grid gap-10 lg:grid-cols-2 lg:gap-16">
          <div className="fade-up">
            <p className="label-s text-on-primary/80">{t.customLabel}</p>
            <h2 id="home-custom" className="h2 mt-4 max-w-(--measure-m)">{t.customTitle}</h2>
            <p className="body-l mt-4 max-w-(--measure-s) text-on-primary/80">{t.customLead}</p>
            <Link href={h("/custom")} className="btn btn-l mt-8 bg-surface text-fg hover:bg-surface-alt max-sm:w-full">{t.customCta}</Link>
          </div>
          <dl className="grid gap-x-8 gap-y-6 sm:grid-cols-2 lg:self-center">
            {t.customPoints.map(([term, desc]) => (
              <div key={term} className="fade-up border-t border-on-primary/30 pt-4">
                <dt className="body-m font-semibold">{term}</dt>
                <dd className="body-s mt-1 text-on-primary/80">{desc}</dd>
              </div>
            ))}
          </dl>
        </div>
      </section>

      {/* 7. Відгуки. */}
      <section className="container-ws section-y" aria-labelledby="home-reviews">
        <SectionHeader lang={lang} id="home-reviews" title={t.reviewsTitle} className="fade-up mb-8" />
        <div className="grid gap-4 lg:grid-cols-3 lg:gap-6">
          {t.reviews.map((r) => (
            <figure key={r.who} className="fade-up rounded-m border border-line bg-surface p-6">
              <blockquote className="quote">{t.q[0]}{r.text}{t.q[1]}</blockquote>
              <figcaption className="mt-6">
                <p className="body-s font-semibold">{r.who}</p>
                <p className="caption text-fg-subtle">{r.what}</p>
              </figcaption>
            </figure>
          ))}
        </div>
        <p className="caption mt-4 text-fg-subtle">{t.reviewsNote}</p>
      </section>

      {/* 8. Питання перед покупкою. FAQPage у JSON-LD — лише на /faq, тут не дублюємо. */}
      <section className="bg-surface section-y" aria-labelledby="home-faq">
        <div className="container-ws grid gap-8 lg:grid-cols-12 lg:gap-16">
          <div className="fade-up lg:col-span-5">
            <h2 id="home-faq" className="h2">{t.faqTitle}</h2>
            <p className="body-l mt-4 max-w-(--measure-s) text-fg-muted">{t.faqLead}</p>
            <Link href={h("/faq")} className="link-arrow mt-6">{t.faqAll} <Icon name="arrowRight" size={14} /></Link>
          </div>
          <div className="fade-up prose-ws lg:col-span-7">
            <Accordion items={faq.map((i) => ({ q: i.q, a: answer(i.a, lang) }))} />
          </div>
        </div>
      </section>

      {/* 9. Підписка — той самий текст, що в підвалі; другий екземпляр форми з власним id. */}
      <section className="border-t border-line section-y" aria-labelledby="home-subscribe">
        <div className="container-ws grid items-end gap-6 lg:grid-cols-2 lg:gap-16">
          <div className="fade-up">
            <h2 id="home-subscribe" className="h3">{t.subTitle}</h2>
            <p className="body-m mt-2 text-fg-muted">{t.subLead}</p>
          </div>
          <SubscribeForm id="subscribe-home" className="fade-up w-full max-w-(--measure-m)" />
        </div>
      </section>
    </>
  );
}
