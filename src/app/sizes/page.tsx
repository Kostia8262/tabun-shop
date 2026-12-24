import Link from "next/link";
import { InfoPage, Section } from "@/components/InfoPage";
import { SIZE_TABLE } from "@/components/BuyBox";

export const metadata = { title: "Таблиця розмірів" };

export default function Sizes() {
  return (
    <InfoPage
      title="Таблиця розмірів"
      crumb="Таблиця розмірів"
      lead="Куртки вестерн-крою сідають вільно, але не мішкувато. Порівняйте свої мірки з таблицею — а сумніви розвіємо в месенджері."
    >
      <Section id="table" title="Розміри курток">
        <div className="-mx-1 overflow-x-auto">
          <table>
            <thead><tr><th>Розмір</th><th>UA</th><th>Обхват грудей, см</th><th>Довжина спинки, см</th><th>Довжина рукава, см</th></tr></thead>
            <tbody>{SIZE_TABLE.map((r) => <tr key={r[0]}>{r.map((c, i) => <td key={i}>{i === 0 ? <b>{c}</b> : c}</td>)}</tr>)}</tbody>
          </table>
        </div>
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
