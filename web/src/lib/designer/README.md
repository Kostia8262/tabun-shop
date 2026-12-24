# Конструктор курток

Швидка прикидка дизайну куртки в 3D: кожна деталь окремо (полички, спинка, кокетки, рукави, вставки рукавів,
манжети, комір, планка, пояс, клапани кишень), стрічка на кокетці, бахрома, вишивка шарами, підкладка, строчка, ґудзики.
Адмінка → «Конструктор» (`/admin/designer`). Модель будується формулами в `components/designer/scene.ts` — файлу моделі немає.

## Файли модуля (усе, що треба перенести при винесенні)

| Що | Де |
|---|---|
| Схема варіанта, значення за замовчуванням, перевірка | `src/lib/designer/schema.ts` (без залежностей) |
| Збереження: таблиця `jacket_designs` у shop.db, картинки в `DATA_DIR/designer/` | `src/lib/designer/store.ts` |
| 3D-сцена (three.js), текстури | `src/components/designer/scene.ts`, `textures.ts` |
| Інтерфейс | `src/components/designer/JacketDesigner.tsx` |
| API: список / збереження / сховати | `src/app/api/admin/designer/route.ts` |
| API: завантаження картинок (WebP, ≤ 2048 px; мініатюри 480) | `src/app/api/admin/designer/upload/route.ts` |
| Віддача картинок (лише адміну) | `src/app/media/designer/[file]/route.ts` |
| Сторінка | `src/app/admin/(panel)/designer/page.tsx` |

Від магазину модуль бере тільки: `getDb()` / `DATA_DIR` (`lib/db.ts`), `adminApiGuard` / `isAdmin` / `requireAdmin`
(`lib/auth.ts`), `PageTitle` і класи дизайн-системи (`btn`, `chip`, `input`). При винесенні — підставити свої.

Варіанти не видаляються — лише позначка `deleted = 1`.
