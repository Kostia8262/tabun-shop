import { notFound } from "next/navigation";
import { InfoPage, type TocItem } from "@/components/InfoPage";
import { asLang, type L10n } from "@/lib/i18n";
import { OfferBody, offerToc } from "@/content/legal/offer";
import { PrivacyBody, privacyToc } from "@/content/legal/privacy";
import { CookiesBody, cookiesToc } from "@/content/legal/cookies";
import { OfferBody as OfferBodyEn, offerToc as offerTocEn } from "@/content/legal/en/offer";
import { PrivacyBody as PrivacyBodyEn, privacyToc as privacyTocEn } from "@/content/legal/en/privacy";
import { CookiesBody as CookiesBodyEn, cookiesToc as cookiesTocEn } from "@/content/legal/en/cookies";

type Doc = { title: string; toc: TocItem[]; Body: () => React.ReactElement };

// Українська редакція — чинна; англійська — переклад для зручності (пометка на початку документа).
const DOCS: Record<string, L10n<Doc>> = {
  offer: {
    uk: { title: "Публічна оферта", toc: offerToc, Body: OfferBody },
    en: { title: "Public Offer", toc: offerTocEn, Body: OfferBodyEn },
  },
  privacy: {
    uk: { title: "Політика конфіденційності", toc: privacyToc, Body: PrivacyBody },
    en: { title: "Privacy Policy", toc: privacyTocEn, Body: PrivacyBodyEn },
  },
  cookies: {
    uk: { title: "Політика cookie", toc: cookiesToc, Body: CookiesBody },
    en: { title: "Cookie Policy", toc: cookiesTocEn, Body: CookiesBodyEn },
  },
};

export function generateStaticParams() {
  return Object.keys(DOCS).map((doc) => ({ doc }));
}

export async function generateMetadata({ params }: { params: Promise<{ lang: string; doc: string }> }) {
  const { lang: l, doc } = await params;
  const lang = asLang(l);
  return { title: DOCS[doc]?.[lang].title ?? (lang === "en" ? "Document" : "Документ") };
}

export default async function Legal({ params }: { params: Promise<{ lang: string; doc: string }> }) {
  const { lang: l, doc } = await params;
  const entry = DOCS[doc];
  if (!entry) notFound();
  const d = entry[asLang(l)];
  return (
    <InfoPage title={d.title} crumb={d.title} toc={d.toc} legal lang={asLang(l)}>
      <d.Body />
    </InfoPage>
  );
}
