// Історії курток для сторінки товару: блок під галереєю, перед частими питаннями (рішення власника 25.12.2026).
// Що в блоці: звідки модель, чому така назва, кому/чому присвячена, про що подумати, і «образ місця».
// Картинки місць — згенеровані образи (Magnific), не фото конкретної точки: у підписі так і пишемо — «образ».
// Факти тут — лише загальновідомі (масті коней, Леся Українка, Червона книга); біографій і «легенд бренду» не вигадуємо.
import type { Lang } from "./i18n";
import type { MotifKey } from "./catalog";

type T = { uk: string; en: string };
export type Story = { story: T; why: T; think: T; place?: PlaceKey };
export type PlaceKey = "steppe" | "mountains" | "pines" | "lake" | "meadow";

export const PLACES: Record<PlaceKey, { src: string; caption: T }> = {
  steppe: { src: "/home/steppe.jpg", caption: { uk: "Образ місця: степ і пагорби над Кільченню, Дніпропетровщина", en: "The place: steppe and low hills above the Kilchen river, Dnipropetrovsk region" } },
  mountains: { src: "/stories/mountains.jpg", caption: { uk: "Образ місця: Карпати, смереки й ранковий туман", en: "The place: the Carpathians, spruces and morning mist" } },
  pines: { src: "/stories/pines.jpg", caption: { uk: "Образ місця: сосновий ліс Полісся надвечір", en: "The place: a Polissia pine forest at dusk" } },
  lake: { src: "/stories/lake.jpg", caption: { uk: "Образ місця: поліське озеро в очереті", en: "The place: a Polissia lake in the reeds" } },
  meadow: { src: "/stories/meadow.jpg", caption: { uk: "Образ місця: узлісся й польові квіти на початку літа", en: "The place: a forest edge and wildflowers in early summer" } },
};

// Місце за мотивом — якщо в історії не вказано своє.
const MOTIF_PLACE: Record<MotifKey, PlaceKey> = { koni: "steppe", vovky: "pines", ptakhy: "lake", hory: "mountains", lysytsia: "meadow", kvity: "meadow" };

const STORIES: Record<string, Story> = {
  "kvitkovyi-kin": {
    story: { uk: "Ця куртка почалася з літнього степу над Кільченню: невисокі пагорби, сухі трави, ехінацея й ромашки на схилах, а внизу — тиха річка у вербах. Саме тут колись паслися табуни, і нам хотілося, щоб кінь на спинці стояв не в порожнечі, а у своїх травах.", en: "This jacket began in the summer steppe above the Kilchen river: low hills, dry grass, echinacea and daisies on the slopes and a quiet river among the willows below. Herds used to graze here, and we wanted the horse on the back to stand in its own grass, not in empty space." },
    why: { uk: "Паломіно — масть коня: золотава шерсть і світла, майже біла грива. Такий кінь на сонці ніби світиться — так само, як піщані й теракотові нитки на сірому денімі.", en: "Palomino is a coat colour: a golden body with a light, almost white mane. In the sun such a horse seems to glow, much like the sand and terracotta threads on grey denim." },
    think: { uk: "Степ здається порожнім, лише доки не зупинишся. Поглянь, скільки в ньому життя, — і де в твоєму дні є місце, куди можна просто вийти й подихати.", en: "The steppe only looks empty until you stop. Notice how much life is in it — and where in your day there is a place you can simply walk out to and breathe." },
    place: "steppe",
  },
  kviten: {
    story: { uk: "Біла куртка з довгою бахромою — це ліс на початку літа, коли на узліссі цвітуть дерева й трави, а вітер ворушить усе одразу. Бахрома рухається на кожному кроці, як листя, а квітуча гілка над кокеткою — як перша, що розпустилася.", en: "A white jacket with long fringe is the forest in early summer, when trees and grasses bloom at its edge and the wind moves everything at once. The fringe sways with every step like leaves, and the blossoming branch above the yoke is the first one to open." },
    why: { uk: "Мавка — лісова дівчина з українських повір'їв і героїня «Лісової пісні» Лесі Українки. Вона живе, доки живе ліс, і цвіте разом із ним.", en: "Mavka is the forest spirit of Ukrainian folk belief and the heroine of Lesia Ukrainka's “The Forest Song”. She lives as long as the forest lives and blooms along with it." },
    think: { uk: "Мавка в «Лісовій пісні» обирає бути живою, навіть коли це боляче. Що в тобі цвіте попри все — і чи даєш ти цьому місце?", en: "In “The Forest Song” Mavka chooses to stay alive even when it hurts. What in you keeps blooming despite everything — and do you give it room?" },
  },
  mustang: {
    story: { uk: "Табун на спинці — головний мотив TABUN, з нього почалася і назва марки. Чотирнадцять відтінків ниток, від піску до іржі, — щоб коні були різними, як у справжньому табуні.", en: "The herd on the back is TABUN's main motif; the brand's name grew out of it. Fourteen thread shades, from sand to rust, so that the horses differ the way they do in a real herd." },
    why: { uk: "Мустанг — дикий кінь прерій. Слово походить від іспанського mesteño — «нічий», кінь без господаря.", en: "A mustang is a wild horse of the prairies. The word comes from the Spanish mesteño — “nobody's”, a horse without an owner." },
    think: { uk: "Кінь у табуні сильний не сам по собі, а тим, що поруч — свої. Хто твій табун?", en: "A horse in a herd is strong not on its own but because its own are beside it. Who is your herd?" },
  },
  "siryi-vovk": {
    story: { uk: "Нічний ліс, місяць над соснами і вовк, що кличе своїх. Вишивка сірими й молочними нитками на темному денімі — щоб малюнок проступав, як у темряві.", en: "A night forest, the moon above the pines and a wolf calling its own. Grey and cream thread on dark denim, so the picture emerges as if out of the dark." },
    why: { uk: "Сірий вовк з українських казок — не злий звір, а помічник, що виносить героя з біди. Ми взяли саме цей образ.", en: "The grey wolf of Ukrainian fairy tales is not a villain but a helper who carries the hero out of trouble. That is the image we took." },
    think: { uk: "Вовк виє не від самотності, а щоб зграя знала, де він. Кому ти давно не давав знати, де ти?", en: "A wolf howls not from loneliness but so the pack knows where it is. Who haven't you let know where you are for a long time?" },
  },
  berkut: {
    story: { uk: "Птах степу з розкритими крилами на всю спинку — крила заходять на плечі, тож куртка ніби обіймає тебе ними. Теплі коричневі й золоті нитки — колір степу в серпні.", en: "A steppe bird with open wings across the whole back — the wings reach onto the shoulders, so the jacket seems to hold you in them. Warm browns and golds — the colour of the steppe in August." },
    why: { uk: "Беркут — один з найбільших орлів, рідкісний птах Червоної книги України. Його видно здалеку, а він бачить ще далі.", en: "The golden eagle is one of the largest eagles and a rare bird in Ukraine's Red Book. You can see it from afar — and it sees farther still." },
    think: { uk: "Беркут довго кружляє, перш ніж обрати. Що ти зараз розглядаєш згори, а не кидаєшся навздогін?", en: "A golden eagle circles for a long time before it chooses. What are you looking at from above right now instead of rushing after it?" },
    place: "steppe",
  },
  karpaty: {
    story: { uk: "Карпатський хребет, смереки і туман, що лежить у долинах зранку. Гладь у зелених і сизих відтінках — як гори, коли до них ще далеко.", en: "The Carpathian ridge, spruces and the mist that lies in the valleys in the morning. Satin stitch in greens and blue-greys — the mountains while they are still far away." },
    why: { uk: "Назва — просто місце. Для багатьох Карпати — перша подорож, перша полонина й перше відчуття, що світ більший за місто.", en: "The name is simply the place. For many, the Carpathians are the first trip, the first mountain meadow and the first sense that the world is bigger than a city." },
    think: { uk: "Туман у горах сходить сам, якщо дочекатися ранку. Що в тебе зараз у тумані — і чи можна просто дочекатися?", en: "Mountain mist lifts on its own if you wait for the morning. What is in the mist for you now — and can you simply wait?" },
  },
  preriia: {
    story: { uk: "Два коні серед полину в м'якій молочній гамі. Укорочений крій до талії — легка куртка на теплий вечір у полі.", en: "Two horses among the wormwood in a soft cream palette. Cropped to the waist — a light jacket for a warm evening in the fields." },
    why: { uk: "Прерія — степ Північної Америки, батьківщина мустангів. Наш степ і їхня прерія схожі: трава до обрію й вітер.", en: "The prairie is the North American steppe, home of the mustangs. Our steppe and their prairie are alike: grass to the horizon and the wind." },
    think: { uk: "Полин гіркий, а пахне так, що його впізнаєш усе життя. Який запах для тебе — дім?", en: "Wormwood is bitter, yet its scent stays with you for life. Which smell means home to you?" },
    place: "steppe",
  },
  "mustang-ukorochena": {
    story: { uk: "Та сама вишивка табуну, що й на «Мустангу», але укорочений крій і сірий денім — для тих, хто носить куртку з сукнею чи високою талією.", en: "The same herd embroidery as the Mustang, but a cropped cut and grey denim — for those who wear a jacket over a dress or high-waisted trousers." },
    why: { uk: "Мустанг — від іспанського mesteño, «нічий»: дикий кінь, який сам обирає дорогу.", en: "Mustang comes from the Spanish mesteño, “nobody's”: a wild horse that chooses its own way." },
    think: { uk: "Свобода — це не відсутність табуну, а право обрати свій. Хто у твоєму табуні — і як ці люди там опинилися?", en: "Freedom is not the absence of a herd but the right to choose your own. Did you choose your people yourself?" },
  },
  lys: {
    story: { uk: "Руда лисиця згорнулася клубком серед трав — тепла, сонна, своя. Яскрава теракота на світлому денімі, щоб лисицю було видно здалеку.", en: "A red fox curled up in the grass — warm, sleepy, at home. Bright terracotta on light denim, so the fox shows from afar." },
    why: { uk: "Лис — герой українських казок і «Лиса Микити» Івана Франка: хитрий, але передусім кмітливий — виплутується з будь-чого.", en: "The fox is a hero of Ukrainian tales and of Ivan Franko's “Fox Mykyta”: cunning, but above all quick-witted — it gets out of anything." },
    think: { uk: "Навіть найкмітливішому треба десь згорнутися й поспати. Де твоє місце, у якому можна нічого не вигадувати?", en: "Even the cleverest needs somewhere to curl up and sleep. Where is your place where you don't have to figure anything out?" },
  },
  "zymovyi-tabun": {
    story: { uk: "Табун у снігопаді — білі й сизі нитки, а всередині хутро шерпа. Куртка для зими, коли степ стає білим і тихим.", en: "A herd in falling snow — white and blue-grey thread, with sherpa fleece inside. A jacket for winter, when the steppe turns white and quiet." },
    why: { uk: "Узимку коні в табуні стають тісніше й гріють одне одного. Звідси й назва — і хутро всередині.", en: "In winter, horses in a herd stand closer and warm each other. Hence the name — and the fleece inside." },
    think: { uk: "Зимою тепло не береться нізвідки — його тримають разом. Кого ти зігрієш цієї зими?", en: "In winter warmth doesn't come from nowhere — it is held together. Whom will you keep warm this winter?" },
    place: "steppe",
  },
  olen: {
    story: { uk: "Олень на галявині й туман між деревами на чорному денімі. Тиха куртка: вишивку помічаєш не одразу, як оленя в лісі.", en: "A deer in a clearing and mist between the trees on black denim. A quiet jacket: you notice the embroidery only after a moment, like a deer in the woods." },
    why: { uk: "Олень — давній образ українських колядок: олень із золотими рогами приходить до хати як знак добра. Ми залишили його простим — без золота.", en: "The deer is an old image of Ukrainian carols: a deer with golden antlers comes to the house as a sign of good. We kept it simple — without the gold." },
    think: { uk: "Олень з'являється, лише коли стоїш тихо. Коли востаннє тиша тривала досить довго, щоб ти щось побачив чи побачила?", en: "A deer appears only when you stand still. When were you last quiet long enough to see something?" },
    place: "mountains",
  },
  oberih: {
    story: { uk: "Пара птахів і геометричний орнамент на кокетці — червоні й чорні нитки, як у старих вишиванках. Кокетка тут — як комір сорочки, де вишивка завжди була найважливішою.", en: "A pair of birds and a geometric ornament on the yoke — red and black thread, as in old embroidered shirts. The yoke works like a shirt collar, where embroidery always mattered most." },
    why: { uk: "Вишивка на сорочці колись була оберегом: птахи — знак весни, дому й пари. Звідси назва.", en: "Embroidery on a shirt was once a protective charm: birds stood for spring, home and a couple. Hence the name." },
    think: { uk: "Обереги вишивали для когось, а не для себе. Для кого ти робиш щось руками — і чи кажеш їм про це?", en: "Charms were embroidered for someone, not for oneself. Whom do you make things by hand for — and do you tell them?" },
    place: "meadow",
  },
  vedmid: {
    story: { uk: "Бурий ведмідь серед сосен — гладь у коричневих тонах на утепленій шерпі. Важка тепла куртка, як сам ведмідь.", en: "A brown bear among the pines — satin stitch in browns on an insulated sherpa. A heavy, warm jacket, like the bear itself." },
    why: { uk: "Бурий ведмідь досі живе в Карпатах. Він сильний, але не нападає без потреби — береже своє.", en: "Brown bears still live in the Carpathians. Strong, yet they don't attack without need — they guard what is theirs." },
    think: { uk: "Ведмідь знає, коли час спати всю зиму. Чи дозволяєш ти собі відпочити, коли настає твоя зима?", en: "A bear knows when it is time to sleep through the winter. Do you let yourself rest when your winter comes?" },
    place: "mountains",
  },
  ozero: {
    story: { uk: "Дві чаплі над озером в очереті — сизі й молочні відтінки на укороченій куртці. Ранок на воді, коли все ще тихо.", en: "Two herons over a lake in the reeds — blue-grey and cream on a cropped jacket. Morning on the water, while everything is still quiet." },
    why: { uk: "Назва — про місце, а не про птахів: про поліські озера, де чаплі годинами стоять на мілині й чекають.", en: "The name is about the place, not the birds: the lakes of Polissia, where herons stand in the shallows for hours, waiting." },
    think: { uk: "Чапля вміє чекати нерухомо. Що в твоєму житті варте того, щоб на нього почекати?", en: "A heron knows how to wait without moving. What in your life is worth waiting for?" },
  },
  "nichna-vovchytsia": {
    story: { uk: "Вовчиця під зоряним небом — срібляста нитка на чорному денімі, що ловить світло ввечері.", en: "A she-wolf under a starry sky — silvery thread on black denim that catches the light in the evening." },
    why: { uk: "Вовчиця — та, що веде й береже зграю вночі. Ми назвали куртку на її честь, а не на честь самотнього вовка.", en: "The she-wolf is the one who leads and guards the pack at night. We named the jacket after her, not after a lone wolf." },
    think: { uk: "Хтось має не спати, поки інші сплять. Хто береже тебе — і чи знає він, що ти це помічаєш?", en: "Someone has to stay awake while the others sleep. Who keeps watch over you — and do they know you notice?" },
    place: "pines",
  },
  "bih-tabuna": {
    story: { uk: "П'ять коней у бігу через усю спинку й рукави — найбільша вишивка в колекції. Її видно з будь-якого боку.", en: "Five galloping horses across the whole back and the sleeves — the largest embroidery in the collection. It shows from every side." },
    why: { uk: "Табун біжить разом, ніхто не відстає. Це і є сенс назви TABUN.", en: "A herd runs together and no one falls behind. That is the meaning of the name TABUN." },
    think: { uk: "Бігти можна швидко самому або далеко разом. Куди біжиш ти — і хто поруч?", en: "You can run fast alone or far together. Where are you running — and who is beside you?" },
    place: "steppe",
  },
  "lisovyi-ptakh": {
    story: { uk: "Сова на гілці серед листя папороті — коричневі й оливкові нитки. Нічний ліс, у якому хтось завжди не спить.", en: "An owl on a branch among fern leaves — brown and olive thread. A night forest where someone is always awake." },
    why: { uk: "Сова — лісовий птах, що бачить у темряві. В українських повір'ях вона знає більше, ніж каже.", en: "The owl is a forest bird that sees in the dark. In Ukrainian folk belief it knows more than it says." },
    think: { uk: "Сова мовчить більше, ніж говорить. Що ти знаєш, але поки не кажеш?", en: "An owl is silent more than it speaks. What do you know but haven't said yet?" },
    place: "pines",
  },
  "vovky-v-sosnakh": {
    story: { uk: "Зграя вовків серед соснового лісу на утепленій шерпі. Зимовий ліс Полісся, де сліди на снігу розповідають більше за звірів.", en: "A pack of wolves in a pine forest on an insulated sherpa. A winter forest in Polissia, where tracks in the snow tell more than the animals do." },
    why: { uk: "Вовки ходять зграєю й тримаються одне одного. Сосни — бо саме там, у поліських борах, вони живуть досі.", en: "Wolves move as a pack and hold together. The pines — because that is where they still live, in the pine woods of Polissia." },
    think: { uk: "Зграя сильна, коли кожен знає своє місце в ній. Яке твоє місце у твоїй зграї?", en: "A pack is strong when everyone knows their place in it. What is your place in yours?" },
  },
  "molochna-preriia": {
    story: { uk: "Білий кінь і дрібні польові квіти по кокетці на світлому денімі. Найсвітліша куртка з кіньми — для літа.", en: "A white horse and small wildflowers across the yoke on light denim. The lightest of our horse jackets — for summer." },
    why: { uk: "Молочна — за кольором: світлий денім, білий кінь, молочні нитки. Прерія — за простором, у якому цей кінь живе.", en: "Milky for the colour: light denim, a white horse, cream thread. Prairie for the open space the horse lives in." },
    think: { uk: "Найсвітліші речі найлегше забруднити — і найбільше хочеться берегти. Що світле ти бережеш?", en: "The lightest things are the easiest to stain — and the ones we most want to keep. What light thing do you protect?" },
    place: "steppe",
  },
};

export function getStory(slug: string, motif: MotifKey): (Story & { placeKey: PlaceKey }) | null {
  const s = STORIES[slug];
  return s ? { ...s, placeKey: s.place ?? MOTIF_PLACE[motif] } : null;
}

export const storyText = (v: T, lang: Lang) => v[lang];
