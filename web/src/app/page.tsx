import Link from "next/link";
import { MOTIFS, PRODUCTS, getProduct, type MotifKey } from "@/lib/catalog";
import { ProductGrid, ProductImage } from "@/components/ProductCard";
import { Benefits } from "@/components/Footer";
import { Icon } from "@/components/Icon";
import { JacketArt } from "@/components/JacketArt";

const REVIEWS = [
  { text: "Ношу третій сезон — жодна нитка не вилізла. Вовки на спині як живі.", who: "Андрій, Львів", what: "Куртка «Сірий вовк»" },
  { text: "Взяла «Мустанг» у розмірі M — сіла ідеально. На вулиці питають, де купила.", who: "Олена, Київ", what: "Джинсова куртка «Мустанг»" },
  { text: "Подарувала чоловікові на річницю. Він не знімає її навіть удома.", who: "Марта, Одеса", what: "Куртка «Біг табуна»" },
];

export default function Home() {
  const hero = getProduct("kvitkovyi-kin")!;
  const fresh = PRODUCTS.filter((p) => p.isNew).slice(0, 4);
  const motifs: MotifKey[] = ["koni", "vovky", "ptakhy", "hory"];

  return (
    <>
      <section className="grid lg:grid-cols-2">
        <div className="container-ws flex flex-col justify-center py-14 lg:py-24 lg:pr-16 lg:pl-[var(--ws-page-margin)]">
          <span className="label-s w-fit rounded-xs bg-accent-soft px-2 py-1.5 text-accent">Вишивка гладдю</span>
          <h1 className="h1 mt-6 max-w-[560px]">Джинсові куртки з вишивкою</h1>
          <p className="body-l mt-6 max-w-[480px] text-fg-muted">Коні, вовки, птахи й гори — готові моделі S–XXL зі щільною вишивкою гладдю. Відправка за 1–2 дні.</p>
          <div className="mt-8 flex flex-wrap gap-3">
            <Link href="/catalog" className="btn btn-primary btn-l">Перейти в каталог</Link>
            <Link href="/custom" className="btn btn-secondary btn-l">Вишивка на замовлення</Link>
          </div>
        </div>
        <Link href={`/product/${hero.slug}`} className="group relative block aspect-[4/5] overflow-hidden bg-surface-alt lg:aspect-auto lg:min-h-[640px]">
          <ProductImage product={hero} className="absolute inset-0" />
          <span className="absolute bottom-5 left-5 flex items-center gap-2 rounded-full bg-surface/90 px-4 py-2 body-s font-medium">
            <Icon name="cube" size={18} /> {hero.name} — покрутіть у 3D
          </span>
        </Link>
      </section>

      <section className="container-ws section-y">
        <div className="mb-8 flex items-end justify-between gap-4">
          <h2 className="h2">Нові вишивки</h2>
          <Link href="/catalog?sort=new" className="link-arrow shrink-0">Дивитися всі <Icon name="arrowRight" size={14} /></Link>
        </div>
        <ProductGrid products={fresh} />
      </section>

      <section className="bg-surface section-y">
        <div className="container-ws">
          <h2 className="h2 mb-8">Обери свій мотив</h2>
          <div className="grid grid-cols-2 gap-4 lg:grid-cols-4 lg:gap-6">
            {motifs.map((m) => {
              const p = PRODUCTS.find((x) => x.motif === m && !x.images)!;
              const n = PRODUCTS.filter((x) => x.motif === m).length;
              return (
                <Link key={m} href={`/catalog?motif=${m}`} className="group block">
                  <div className="aspect-[4/5] overflow-hidden rounded-s">
                    <JacketArt product={p} className="h-full w-full transition duration-500 group-hover:scale-[1.03]" />
                  </div>
                  <div className="mt-3 flex items-baseline justify-between">
                    <span className="h4">{MOTIFS[m]}</span>
                    <span className="caption text-fg-subtle">{n} моделей</span>
                  </div>
                </Link>
              );
            })}
          </div>
        </div>
      </section>

      <section className="bg-surface-alt section-y" id="how">
        <div className="container-ws grid items-center gap-10 lg:grid-cols-2">
          <div className="aspect-square overflow-hidden rounded-s bg-surface">
            <ProductImage product={hero} index={1} />
          </div>
          <div>
            <p className="label-s text-accent">Як ми вишиваємо</p>
            <h2 className="h2 mt-4">Від ескізу до останнього стібка — 3 тижні</h2>
            <div className="mt-10 grid gap-8 sm:grid-cols-2">
              {[
                ["01", "Ескіз", "Малюємо візерунок під конкретну куртку: розмір спинки, кишені, комір."],
                ["02", "Нитки", "Підбираємо до 20 відтінків на одну вишивку й переносимо малюнок на денім."],
                ["03", "Вишивка", "Вишиваємо гладдю на машині за нашою програмою, людина стежить за кожним проходом."],
                ["04", "Перевірка", "Закріплюємо шви з виворіту, перевіряємо кожен стібок і пакуємо."],
              ].map(([n, t, d]) => (
                <div key={n} className="border-t border-line-strong pt-4">
                  <p className="h3 text-accent">{n}</p>
                  <p className="body-s mt-2 font-semibold">{t}</p>
                  <p className="body-s mt-1 text-fg-muted">{d}</p>
                </div>
              ))}
            </div>
          </div>
        </div>
      </section>

      <section className="container-ws section-y">
        <h2 className="h2 mb-8">Що кажуть власники</h2>
        <div className="grid gap-4 lg:grid-cols-3 lg:gap-6">
          {REVIEWS.map((r) => (
            <figure key={r.who} className="rounded-m border border-line bg-surface p-6">
              <blockquote className="quote">«{r.text}»</blockquote>
              <figcaption className="mt-6">
                <p className="body-s font-semibold">{r.who}</p>
                <p className="caption text-fg-subtle">{r.what}</p>
              </figcaption>
            </figure>
          ))}
        </div>
        <p className="caption mt-4 text-fg-subtle">Відгуки-приклади для тестового стенду — замінимо справжніми перед запуском.</p>
      </section>

      <Benefits />
    </>
  );
}
