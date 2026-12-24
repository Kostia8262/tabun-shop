import { notFound } from "next/navigation";
import { InfoPage, type TocItem } from "@/components/InfoPage";
import { OfferBody, offerToc } from "@/content/legal/offer";
import { PrivacyBody, privacyToc } from "@/content/legal/privacy";
import { CookiesBody, cookiesToc } from "@/content/legal/cookies";

const DOCS: Record<string, { title: string; toc: TocItem[]; Body: () => React.ReactElement }> = {
  offer: { title: "Публічна оферта", toc: offerToc, Body: OfferBody },
  privacy: { title: "Політика конфіденційності", toc: privacyToc, Body: PrivacyBody },
  cookies: { title: "Політика cookie", toc: cookiesToc, Body: CookiesBody },
};

export function generateStaticParams() {
  return Object.keys(DOCS).map((doc) => ({ doc }));
}

export async function generateMetadata({ params }: { params: Promise<{ doc: string }> }) {
  const { doc } = await params;
  return { title: DOCS[doc]?.title ?? "Документ" };
}

export default async function Legal({ params }: { params: Promise<{ doc: string }> }) {
  const { doc } = await params;
  const d = DOCS[doc];
  if (!d) notFound();
  return (
    <InfoPage title={d.title} crumb={d.title} toc={d.toc} legal>
      <d.Body />
    </InfoPage>
  );
}
