// Реквізити продавця — ОДНЕ місце для всіх документів і сторінок.
// ФОП і реквізити ті самі, що в My Computer Academy (рішення власника 24.12.2026):
// звіряти з блоком «Реквізити Виконавця» оферти mycomputer.education, а не вигадувати.
export const COMPANY = {
  brand: "TABUN",
  seller: "ФОП Піменов К.Ю.",
  registry: "запис в ЄДР № 2010350000000934653",
  taxId: "3498404577",
  address: "м. Дніпро, просп. Олександра Поля, буд. 28, корп. А, офіс 415",
  iban: "UA903052990000026000050664206",
  bank: "АТ КБ «ПРИВАТБАНК»",
  email: "hello@tabun.example", // заглушка: справжню пошту дасть власник
  phone: "+38 (068) 252-28-76",
  phoneHref: "tel:+380682522876",
  phone2: "+38 (095) 462-46-72",
  phone2Href: "tel:+380954624672",
  hours: "щодня з 10:00 до 19:00",
  site: "tabun.mycomputer.education",
  // Месенджери: Telegram і Viber — на 068, WhatsApp — на 095 (як у My Computer Academy).
  // Посилання на Viber власник дасть окремо — поки відкриваємо чат за номером.
  messengers: {
    telegram: "https://t.me/+380682522876",
    viber: "viber://chat?number=%2B380682522876",
    whatsapp: "https://api.whatsapp.com/send?phone=380954624672",
  },
  // Соцмережі — поки заглушки (href "#"): сторінок бренду ще немає.
  socials: [
    { name: "Telegram", icon: "telegram", href: "#" },
    { name: "Instagram", icon: "instagram", href: "#" },
    { name: "Facebook", icon: "facebook", href: "#" },
    { name: "TikTok", icon: "tiktok", href: "#" },
  ],
  docsDate: "24.12.2026",
  isDraft: true, // плашка «чернетка» на юридичних сторінках: пошта ще заглушка
};

// Те самі реквізити англійською (транслітерація для /en: документи й контакти). Юридично чинні — українські.
export const COMPANY_EN = {
  seller: "Sole proprietor (FOP) Pimenov K. Yu.",
  sellerShort: "FOP Pimenov K. Yu.",
  registry: "Unified State Register entry No. 2010350000000934653",
  taxId: COMPANY.taxId,
  address: "Office 415, Building A, 28 Oleksandra Polia Ave., Dnipro, Ukraine",
  addressShort: "28a Oleksandra Polia Ave., Dnipro",
  bank: "JSC CB PrivatBank",
  hours: "daily, 10:00–19:00 (Kyiv time)",
};

// Поки пошта — заглушка, її не показуємо на сторінках (UX-аудит 25.12: mailto на .example — тупик для покупця).
export const HAS_EMAIL = !COMPANY.email.endsWith(".example");
