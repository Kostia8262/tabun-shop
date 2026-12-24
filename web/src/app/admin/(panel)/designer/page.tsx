import { requireAdmin } from "@/lib/auth";
import { PageTitle } from "@/components/admin/blocks";
import { JacketDesigner } from "@/components/designer/JacketDesigner";

export const metadata = { title: "Конструктор курток" };
export const dynamic = "force-dynamic";

// Конструктор для швидкої прикидки дизайнів. Модуль самодостатній — див. src/lib/designer/README.md.
export default async function DesignerAdmin() {
  await requireAdmin(); // перевірка в самій сторінці: RSC-запит може оминути layout
  return (
    <div className="space-y-4">
      <PageTitle title="Конструктор курток" />
      <p className="body-s max-w-[760px] text-fg-muted">
        Прикидка, як виглядатиме майбутня куртка. Кожна деталь окремо: свій колір або своя картинка (принт, вставка іншої тканини).
        Стрічку можна завантажити фото тесьми, вишивку — вибрати з мотивів або завантажити ескіз і поставити кліком по куртці.
      </p>
      <JacketDesigner />
    </div>
  );
}
