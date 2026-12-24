import { InfoPage, Section } from "@/components/InfoPage";
import { asLang } from "@/lib/i18n";

type P = { params: Promise<{ lang: string }> };

export async function generateMetadata({ params }: P) {
  const lang = asLang((await params).lang);
  return { title: lang === "en" ? "Caring for your embroidery" : "Догляд за вишивкою" };
}

export default async function Care({ params }: P) {
  const lang = asLang((await params).lang);
  if (lang === "en") {
    return (
      <InfoPage
        lang={lang}
        title="Caring for your embroidery"
        crumb="Care"
        lead="Denim only gets better with time, and the embroidery will last for years if you follow a few simple rules."
      >
        <Section id="wash" title="Washing">
          <ul>
            <li>Wash rarely: denim doesn’t like frequent washing. Spot-clean marks with a damp sponge.</li>
            <li>Always inside out, on a delicate cycle at 30 °C, with a liquid detergent for dark clothes.</li>
            <li>No spin or the lowest spin speed; no bleach or chlorine-based stain removers.</li>
            <li>Wash it on its own the first two times: the indigo may bleed a little.</li>
          </ul>
        </Section>
        <Section id="dry" title="Drying">
          <p>Hang the jacket on a hanger or lay it flat. Don’t tumble-dry it or dry it on a radiator — the embroidery thread shrinks differently from the denim, and the design can pucker.</p>
        </Section>
        <Section id="iron" title="Ironing">
          <p>Inside out, on a medium setting. Iron the embroidery only through a cotton cloth and without pressing down, so the satin stitch doesn’t get flattened.</p>
        </Section>
        <Section id="store" title="Storage">
          <p>On a wide hanger, without folding the embroidery in half. In summer, keep it in a cotton garment bag, away from direct sunlight.</p>
          <p className="note">Snagged a thread? Don’t pull it or cut it off — message us and we’ll tell you what to do or fix it.</p>
        </Section>
      </InfoPage>
    );
  }
  return (
    <InfoPage
      lang={lang}
      title="Догляд за вишивкою"
      crumb="Догляд"
      lead="Денім з часом стає тільки кращим, а вишивка служить роками, якщо дотримуватися кількох простих правил."
    >
      <Section id="wash" title="Прання">
        <ul>
          <li>Періть рідко: денім не любить частого прання. Плями — точково, вологою губкою.</li>
          <li>Тільки навиворіт, на делікатному режимі при 30 °C, з рідким засобом для темних речей.</li>
          <li>Без віджиму або на мінімальних обертах, без відбілювачів і плямовивідників з хлором.</li>
          <li>Перші два прання — окремо: індиго може трохи фарбувати.</li>
        </ul>
      </Section>
      <Section id="dry" title="Сушіння">
        <p>Розправте куртку на плічках або на горизонтальній поверхні. Не сушіть у сушильній машині й на батареї — нитки вишивки дають усадку інакше, ніж денім, і візерунок може стягнутися.</p>
      </Section>
      <Section id="iron" title="Прасування">
        <p>З виворіту, на середній температурі. Вишивку — тільки через бавовняну тканину і без натиску, щоб не розплющити гладь.</p>
      </Section>
      <Section id="store" title="Зберігання">
        <p>На широких плічках, не складаючи вишивку навпіл. Влітку — в чохлі з бавовни, подалі від прямого сонця.</p>
        <p className="note">Зачепили нитку? Не тягніть і не обрізайте — напишіть нам, підкажемо або полагодимо.</p>
      </Section>
    </InfoPage>
  );
}
