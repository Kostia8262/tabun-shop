import Link from "next/link";
import { InfoPage, Section } from "@/components/InfoPage";
import { SIZE_TABLE } from "@/lib/catalog";
import { asLang, lhref } from "@/lib/i18n";

type P = { params: Promise<{ lang: string }> };

export async function generateMetadata({ params }: P) {
  const lang = asLang((await params).lang);
  return { title: lang === "en" ? "Size guide" : "Таблиця розмірів" };
}

const Table = ({ head }: { head: string[] }) => (
  <div className="-mx-1 overflow-x-auto">
    <table>
      <thead><tr>{head.map((c) => <th key={c}>{c}</th>)}</tr></thead>
      <tbody>{SIZE_TABLE.map((r) => <tr key={r[0]}>{r.map((c, i) => <td key={i}>{i === 0 ? <b>{c}</b> : c}</td>)}</tr>)}</tbody>
    </table>
  </div>
);

export default async function Sizes({ params }: P) {
  const lang = asLang((await params).lang);
  if (lang === "en") {
    const h = (p: string) => lhref(lang, p);
    return (
      <InfoPage
        lang={lang}
        title="Size guide"
        crumb="Size guide"
        lead="Our western-cut jackets have a relaxed fit without being baggy. Compare your measurements with the chart. Not sure which size to pick? Message us."
      >
        <Section id="table" title="Jacket sizes">
          <Table head={["Size", "UA size", "Chest, cm", "Back length, cm", "Sleeve length, cm"]} />
        </Section>
        <Section id="measure" title="How to measure">
          <ol className="steps">
            <li><b>Chest</b> — run the tape horizontally around the fullest part, under the arms. Don’t pull it tight.</li>
            <li><b>Back length</b> — from the bone at the base of your neck down to where you’d like the jacket to end.</li>
            <li><b>Sleeve</b> — from the shoulder seam to the wrist bone, with your arm slightly bent.</li>
          </ol>
        </Section>
        <Section id="tips" title="Between two sizes">
          <ul>
            <li>Planning to wear it over a jumper or hoodie — size up.</li>
            <li>Want a closer fit — size down.</li>
            <li>The insulated “Sherpa” style runs half a size smaller.</li>
          </ul>
          <p className="note">Not sure? Send us your height, weight and chest measurement via the <Link href={h("/contacts")}>contacts</Link> page. If the size isn’t right, we’ll exchange it: <Link href={h("/returns")}>exchange terms</Link>.</p>
        </Section>
      </InfoPage>
    );
  }
  return (
    <InfoPage
      lang={lang}
      title="Таблиця розмірів"
      crumb="Таблиця розмірів"
      lead="Куртки вестерн-крою сідають вільно, але не мішкувато. Порівняйте свої мірки з таблицею. Не знаєте, який розмір обрати, — напишіть нам у месенджер."
    >
      <Section id="table" title="Розміри курток">
        <Table head={["Розмір", "UA", "Обхват грудей, см", "Довжина спинки, см", "Довжина рукава, см"]} />
      </Section>
      <Section id="measure" title="Як зняти мірки">
        <ol className="steps">
          <li><b>Груди</b> — сантиметр горизонтально через найширші точки, під пахвами. Не затягуйте.</li>
          <li><b>Довжина спинки</b> — від шийного хребця (кісточка внизу шиї) до місця, де хочете бачити низ куртки.</li>
          <li><b>Рукав</b> — від плечового шва до кісточки зап’ястя, рука трохи зігнута.</li>
        </ol>
      </Section>
      <Section id="tips" title="Між двома розмірами">
        <ul>
          <li>Носитимете на светр чи худі — беріть більший.</li>
          <li>Хочете, щоб сиділа по фігурі, — менший.</li>
          <li>Модель «Шерпа» з утеплювачем всередині тісніша на пів розміру.</li>
        </ul>
        <p className="note">Не впевнені — напишіть зріст, вагу й мірку грудей на сторінці <Link href="/contacts">контактів</Link>. Якщо не вгадали, обміняємо розмір: <Link href="/returns">умови обміну</Link>.</p>
      </Section>
    </InfoPage>
  );
}
