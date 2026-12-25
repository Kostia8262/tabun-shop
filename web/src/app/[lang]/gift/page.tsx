import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { GiftView } from "@/components/GiftView";
import { asLang, money } from "@/lib/i18n";
import { GIFT_AMOUNTS, GIFT_VALID_MONTHS, GIFTS_ON } from "@/lib/gift-meta";

const MIN = money(GIFT_AMOUNTS[0]), MAX = money(GIFT_AMOUNTS[GIFT_AMOUNTS.length - 1]);

type P = { params: Promise<{ lang: string }> };

export async function generateMetadata({ params }: P): Promise<Metadata> {
  const en = asLang((await params).lang) === "en";
  if (!GIFTS_ON) return {};
  return en
    ? { title: "Gift card", description: `A TABUN gift card: an e-code for any embroidered denim jacket. ${MIN} to ${MAX}, valid for ${GIFT_VALID_MONTHS} months.` }
    : { title: "Подарунковий сертифікат", description: `Подарунковий сертифікат TABUN — електронний код на будь-яку джинсову куртку з вишивкою. Від ${MIN} до ${MAX}, діє ${GIFT_VALID_MONTHS} місяців.` };
}

export default function GiftPage() {
  if (!GIFTS_ON) notFound(); // сертифікати вимкнено — див. gift-meta.ts
  return <GiftView />;
}
