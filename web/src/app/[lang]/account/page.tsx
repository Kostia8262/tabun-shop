import type { Metadata } from "next";
import { currentCustomer, customerOrders, loginEnabled, prettyPhone } from "@/lib/customer";
import { asLang } from "@/lib/i18n";
import { LoginFlow, Profile } from "./parts";

export async function generateMetadata({ params }: { params: Promise<{ lang: string }> }): Promise<Metadata> {
  return { title: asLang((await params).lang) === "en" ? "Account" : "Кабінет", robots: { index: false, follow: false } };
}
export const dynamic = "force-dynamic";

export default async function Account() {
  const c = await currentCustomer();
  if (!c) return <LoginFlow enabled={loginEnabled()} />;
  return (
    <Profile
      phone={prettyPhone(c.phone)}
      initial={{ name: c.name ?? "", email: c.email ?? "", city: c.city ?? "", branch: c.branch ?? "", cityRef: c.np_city_ref ?? "", whRef: c.np_wh_ref ?? "" }}
      orders={customerOrders(c.phone)}
    />
  );
}
