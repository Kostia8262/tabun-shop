import Link from "next/link";
import { InfoPage, Section } from "@/components/InfoPage";
import { asLang, lhref } from "@/lib/i18n";

type P = { params: Promise<{ lang: string }> };

export async function generateMetadata({ params }: P) {
  const lang = asLang((await params).lang);
  return { title: lang === "en" ? "About the workshop" : "Про майстерню" };
}

export default async function About({ params }: P) {
  const lang = asLang((await params).lang);
  if (lang === "en") {
    return (
      <InfoPage
        lang={lang}
        title="About the TABUN workshop"
        crumb="About us"
        lead="Tabun means a herd — wild horses running together. We make western-cut denim jackets and embroider them with horses, wolves, birds and mountains: things you’ll want to live with for more than one season."
        toc={[
          { id: "idea", title: "What we do" },
          { id: "how", title: "How we embroider" },
          { id: "masters", title: "The workshop" },
          { id: "custom", title: "Custom embroidery" },
        ]}
      >
        <Section id="idea" title="What we do">
          <p>We take heavy denim and sew jackets in a classic western cut — with a yoke, metal buttons and flap pockets — then turn the back, collar or front panels into a canvas for embroidery.</p>
          <p>Runs are small: each motif comes out as a limited series, and then we move on to the next one.</p>
        </Section>
        <Section id="how" title="How we embroider">
          <ol className="steps">
            <li><b>Sketch.</b> We draw the motif for a specific style and size, so the composition sits right along the yoke and seams.</li>
            <li><b>Thread.</b> We match the shades to the denim: deep tones on light denim, warm contrasting ones on dark.</li>
            <li><b>Program.</b> We turn the sketch into a program for the embroidery machine, setting the direction and density of every stitch by hand.</li>
            <li><b>Satin stitch.</b> The machine embroiders in dense satin stitch — a large back piece takes several hours, and a person watches the machine the whole time.</li>
            <li><b>Check.</b> We secure the inside so threads don’t snag, steam the jacket and pack it.</li>
          </ol>
        </Section>
        <Section id="masters" title="The workshop">
          <p>Here we’ll introduce the people who draw the sketches, set up the machine and check every jacket — with photos and their stories. This page is being filled in before the shop launches.</p>
          <p>Hand embroidery is coming too, as a separate line — we’ll tell you about it once it’s here.</p>
        </Section>
        <Section id="custom" title="Custom embroidery">
          <p>Want your own horse, your dog or the mountains you grew up with? Send us the idea — we’ll draw a sketch and embroider it on one of our jackets or on something of yours.</p>
          <p><Link href={lhref(lang, "/custom")}>Order custom embroidery →</Link></p>
        </Section>
      </InfoPage>
    );
  }
  return (
    <InfoPage
      lang={lang}
      title="Про майстерню TABUN"
      crumb="Про майстерню"
      lead="Табун — це вільні коні, що біжать разом. Ми робимо джинсові куртки вестерн-крою і вишиваємо на них коней, вовків, птахів і гори — те, з чим хочеться прожити не один сезон."
      toc={[
        { id: "idea", title: "Що ми робимо" },
        { id: "how", title: "Як ми вишиваємо" },
        { id: "masters", title: "Майстерня" },
        { id: "custom", title: "Вишивка на замовлення" },
      ]}
    >
      <Section id="idea" title="Що ми робимо">
        <p>Беремо щільний денім, шиємо куртки класичного вестерн-крою — з кокеткою, металевими ґудзиками й кишенями з клапанами — і перетворюємо спинку, комір чи пілочки на полотно для вишивки.</p>
        <p>Тиражі маленькі: кожен мотив виходить обмеженою серією, а потім ми переходимо до нового.</p>
      </Section>
      <Section id="how" title="Як ми вишиваємо">
        <ol className="steps">
          <li><b>Ескіз.</b> Малюємо мотив під конкретну модель і розмір, щоб композиція лягла по кокетці й швах.</li>
          <li><b>Нитки.</b> Підбираємо відтінки під колір деніму: на світлому — глибокі, на темному — теплі й контрастні.</li>
          <li><b>Програма.</b> Переводимо ескіз у програму для вишивальної машини: напрям і щільність кожного стібка задаємо вручну.</li>
          <li><b>Гладь.</b> Вишиваємо на машині щільною гладдю — велика спинка займає кілька годин, і за машиною весь час стежить людина.</li>
          <li><b>Перевірка.</b> Закріплюємо виворіт, щоб нитки не зачіплялися, відпарюємо й пакуємо.</li>
        </ol>
      </Section>
      <Section id="masters" title="Майстерня">
        <p>Розповімо, хто готує ескізи, налаштовує машину й перевіряє кожну куртку, — з фото й історіями. Сторінка наповнюється перед запуском магазину.</p>
        <p>Ручна вишивка в нас теж буде — окремою лінійкою, про неї розповімо, коли вона зʼявиться.</p>
      </Section>
      <Section id="custom" title="Вишивка на замовлення">
        <p>Хочете свого коня, собаку чи краєвид рідних гір? Надішліть ідею — намалюємо ескіз і вишиємо на нашій куртці або на вашій речі.</p>
        <p><Link href="/custom">Замовити вишивку →</Link></p>
      </Section>
    </InfoPage>
  );
}
