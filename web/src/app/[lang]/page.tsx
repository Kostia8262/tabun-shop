import Link from "next/link";
import { PRODUCTS, getProduct, motifLabel, ptext, type MotifKey } from "@/lib/catalog";
import { asLang, lhref } from "@/lib/i18n";
import { ProductGrid, ProductImage } from "@/components/ProductCard";
import { Benefits } from "@/components/Footer";
import { Icon } from "@/components/Icon";
import { JacketArt } from "@/components/JacketArt";

const T = {
  uk: {
    badge: "Вишивка гладдю",
    h1: "Джинсові куртки з вишивкою",
    lead: "Коні, вовки, птахи й гори — готові моделі S–XXL зі щільною вишивкою гладдю. Відправка за 1–2 дні.",
    toCatalog: "Перейти в каталог",
    custom: "Вишивка на замовлення",
    spin: "покрутіть у 3D",
    fresh: "Нові вишивки",
    seeAll: "Дивитися всі",
    pickMotif: "Обери свій мотив",
    models: (n: number) => `${n} моделей`,
    howLabel: "Як ми вишиваємо",
    howTitle: "Від ескізу до останнього стібка — 3 тижні",
    steps: [
      ["01", "Ескіз", "Малюємо візерунок під конкретну куртку: розмір спинки, кишені, комір."],
      ["02", "Нитки", "Підбираємо до 20 відтінків на одну вишивку й переносимо малюнок на денім."],
      ["03", "Вишивка", "Вишиваємо гладдю на машині за нашою програмою, людина стежить за кожним проходом."],
      ["04", "Перевірка", "Закріплюємо шви з виворіту, перевіряємо кожен стібок і пакуємо."],
    ],
    reviewsTitle: "Що кажуть власники",
    reviews: [
      { text: "Ношу третій сезон — жодна нитка не вилізла. Вовки на спині як живі.", who: "Андрій, Львів", what: "Куртка «Сірий вовк»" },
      { text: "Взяла «Мустанг» у розмірі M — сіла ідеально. На вулиці питають, де купила.", who: "Олена, Київ", what: "Джинсова куртка «Мустанг»" },
      { text: "Подарувала чоловікові на річницю. Він не знімає її навіть удома.", who: "Марта, Одеса", what: "Куртка «Біг табуна»" },
    ],
    reviewsNote: "Відгуки-приклади для тестового стенду — замінимо справжніми перед запуском.",
    q: ["«", "»"],
  },
  en: {
    badge: "Satin-stitch embroidery",
    h1: "Embroidered denim jackets",
    lead: "Horses, wolves, birds and mountains — ready-to-wear jackets in S–XXL with dense satin-stitch embroidery. Dispatched in 1–2 days.",
    toCatalog: "Shop the catalogue",
    custom: "Custom embroidery",
    spin: "spin it in 3D",
    fresh: "New embroidery",
    seeAll: "See all",
    pickMotif: "Pick your motif",
    models: (n: number) => `${n} ${n === 1 ? "design" : "designs"}`,
    howLabel: "How we embroider",
    howTitle: "From sketch to the last stitch — 3 weeks",
    steps: [
      ["01", "Sketch", "We draw the design for a specific jacket: the size of the back, the pockets, the collar."],
      ["02", "Thread", "We pick up to 20 shades for one piece and transfer the drawing onto the denim."],
      ["03", "Embroidery", "The machine stitches the satin stitch from our own program, with a person watching every pass."],
      ["04", "Check", "We secure the stitches on the inside, check every one and pack the jacket."],
    ],
    reviewsTitle: "What owners say",
    reviews: [
      { text: "Third season wearing it and not a single thread has come loose. The wolves on the back look alive.", who: "Andrii, Lviv", what: "“Grey Wolf” jacket" },
      { text: "Got the “Mustang” in M and it fits perfectly. People stop me in the street to ask where it’s from.", who: "Olena, Kyiv", what: "“Mustang” denim jacket" },
      { text: "I gave it to my husband for our anniversary. He won’t take it off, even at home.", who: "Marta, Odesa", what: "“Herd on the Run” jacket" },
    ],
    reviewsNote: "Sample reviews for the test site — we’ll replace them with real ones before launch.",
    q: ["“", "”"],
  },
};

export default async function Home({ params }: { params: Promise<{ lang: string }> }) {
  const lang = asLang((await params).lang);
  const t = T[lang];
  const h = (p: string) => lhref(lang, p);
  const hero = getProduct("kvitkovyi-kin")!;
  const fresh = PRODUCTS.filter((p) => p.isNew).slice(0, 4);
  const motifs: MotifKey[] = ["koni", "vovky", "ptakhy", "hory"];

  return (
    <>
      <section className="grid lg:grid-cols-2">
        <div className="container-ws flex flex-col justify-center py-14 lg:py-24 lg:pr-16 lg:pl-[var(--ws-page-margin)]">
          <span className="hero-in hero-in-1 label-s w-fit rounded-xs bg-accent-soft px-2 py-1.5 text-accent">{t.badge}</span>
          <h1 className="hero-in hero-in-2 h1 mt-6 max-w-[560px]">{t.h1}</h1>
          <p className="hero-in hero-in-3 body-l mt-6 max-w-[480px] text-fg-muted">{t.lead}</p>
          <div className="hero-in hero-in-4 mt-8 flex flex-wrap gap-3">
            <Link href={h("/catalog")} className="btn btn-primary btn-l">{t.toCatalog}</Link>
            <Link href={h("/custom")} className="btn btn-secondary btn-l">{t.custom}</Link>
          </div>
        </div>
        <Link href={h(`/product/${hero.slug}`)} className="hero-img-in group relative block aspect-[4/5] overflow-hidden bg-surface-alt lg:aspect-auto lg:min-h-[640px]">
          <ProductImage product={hero} className="absolute inset-0 transition-[scale] duration-700 ease-[var(--ease-out)] group-hover:scale-[1.03]" />
          <span className="hero-in hero-in-4 absolute bottom-5 left-5 flex items-center gap-2 rounded-full bg-surface/90 px-4 py-2 body-s font-medium">
            <Icon name="cube" size={18} /> {ptext(hero, lang).name} — {t.spin}
          </span>
        </Link>
      </section>

      <section className="container-ws section-y">
        <div className="fade-up mb-8 flex items-end justify-between gap-4">
          <h2 className="h2">{t.fresh}</h2>
          <Link href={h("/catalog?sort=new")} className="link-arrow shrink-0">{t.seeAll} <Icon name="arrowRight" size={14} /></Link>
        </div>
        <ProductGrid products={fresh} />
      </section>

      <section className="bg-surface section-y">
        <div className="container-ws">
          <h2 className="fade-up h2 mb-8">{t.pickMotif}</h2>
          <div className="grid grid-cols-2 gap-4 lg:grid-cols-4 lg:gap-6">
            {motifs.map((m) => {
              const p = PRODUCTS.find((x) => x.motif === m && !x.images)!;
              const n = PRODUCTS.filter((x) => x.motif === m).length;
              return (
                <Link key={m} href={h(`/catalog?motif=${m}`)} className="fade-up press group block">
                  <div className="aspect-[4/5] overflow-hidden rounded-s">
                    <JacketArt product={p} lang={lang} className="h-full w-full transition-[scale] duration-500 ease-[var(--ease-out)] group-hover:scale-[1.04]" />
                  </div>
                  <div className="mt-3 flex items-baseline justify-between">
                    <span className="h4">{motifLabel(m, lang)}</span>
                    <span className="caption text-fg-subtle">{t.models(n)}</span>
                  </div>
                </Link>
              );
            })}
          </div>
        </div>
      </section>

      <section className="bg-surface-alt section-y" id="how">
        <div className="container-ws grid items-center gap-10 lg:grid-cols-2">
          <div className="fade-up aspect-square overflow-hidden rounded-s bg-surface">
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

      <section className="container-ws section-y">
        <h2 className="fade-up h2 mb-8">{t.reviewsTitle}</h2>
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

      <Benefits />
    </>
  );
}
