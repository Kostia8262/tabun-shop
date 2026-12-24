import { notFound } from "next/navigation";
import { InfoPage } from "@/components/InfoPage";

const DOCS: Record<string, string> = { offer: "Публічна оферта", privacy: "Політика конфіденційності", cookies: "Політика cookie" };
export function generateStaticParams() {
  return Object.keys(DOCS).map((doc) => ({ doc }));
}
export default async function Legal({ params }: { params: Promise<{ doc: string }> }) {
  const { doc } = await params;
  const title = DOCS[doc];
  if (!title) notFound();
  return (
    <InfoPage title={title} crumb={title}>
      <p>Текст документа зʼявиться перед запуском магазину — після реєстрації ФОП і підключення оплати.</p>
      {doc === "cookies" && <p>Зараз сайт зберігає в браузері лише кошик, обране, вашу згоду та джерело переходу (utm-мітки). Рекламний піксель Meta вмикається тільки після вашої згоди.</p>}
    </InfoPage>
  );
}
