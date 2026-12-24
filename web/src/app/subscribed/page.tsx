import Link from "next/link";

export const metadata = { title: "Підписка", robots: { index: false, follow: false } };

// Відповідь панелі розсилок людською мовою. Збій панелі людині не показуємо: адреса збережена й буде дослана.
const FAIL: Record<string, string> = {
  invalid_email: "Схоже, в адресі помилка. Перевірте її й спробуйте ще раз.",
  too_many: "Забагато спроб. Спробуйте за годину.",
};

export default async function Subscribed({ searchParams }: { searchParams: Promise<{ s?: string; m?: string }> }) {
  const { s = "", m = "" } = await searchParams;
  const typo = s === "typo" && /^[^\s@<>"]+@[^\s@<>"]+$/.test(m) ? m : "";
  const fail = typo ? `Можливо, ви мали на увазі ${typo}? Підпишіться ще раз із правильною адресою.` : FAIL[s];
  return (
    <div className="container-ws py-20 text-center">
      <h1 className="h2">{fail ? "Не вдалося підписатися" : "Дякуємо за підписку"}</h1>
      <p className="body-m mx-auto mt-3 max-w-[520px] text-fg-muted">{fail || "Раз на місяць — нові вишивки й історії створення. Перевірте пошту: ми надіслали вітального листа."}</p>
      <Link href={fail ? "/#subscribe" : "/catalog"} className="btn btn-primary mt-8">{fail ? "Спробувати ще раз" : "До каталогу"}</Link>
    </div>
  );
}
