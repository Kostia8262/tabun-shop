import { InfoPage } from "@/components/InfoPage";
export const metadata = { title: "Контакти" };
export default function Contacts() {
  return (
    <InfoPage title="Контакти" crumb="Контакти">
      <section><h2>Телефон</h2><p><a href="tel:+380000000000" className="text-fg underline">(067) 000-00-00</a> · щодня 10:00–19:00</p></section>
      <section><h2>Месенджери</h2><p>Telegram, Viber, Instagram — посилання додамо перед запуском.</p></section>
      <p className="caption">Тестовий стенд: контакти умовні.</p>
    </InfoPage>
  );
}
