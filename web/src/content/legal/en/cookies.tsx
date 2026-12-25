import Link from "next/link";
import { COMPANY } from "@/lib/company";
import { lhref } from "@/lib/i18n";
import { Section, type TocItem } from "@/components/InfoPage";
import { TranslationNote } from "./offer";

export const cookiesToc: TocItem[] = [
  { id: "what", title: "1. What they are" },
  { id: "needed", title: "2. Necessary" },
  { id: "ads", title: "3. Advertising" },
  { id: "manage", title: "4. How to manage them" },
];

const NEEDED = [
  ["tabun_cart_v1", "Cart contents", "until the browser data is cleared"],
  ["tabun_fav_v1", "Favourite products", "until the browser data is cleared"],
  ["tabun_consent_v1", "That you have already seen the cookie banner", "until the browser data is cleared"],
  ["tabun_first_touch_v1", "Where you first came from: utm tags, landing page, gclid / fbclid", "until the browser data is cleared"],
];
const ADS = [
  ["_fbp", "Meta Pixel: recognises the browser to evaluate advertising", "up to 90 days"],
  ["_fbc", "Meta Pixel: stores the click ID from a Facebook / Instagram ad", "up to 90 days"],
];

function Table({ rows }: { rows: string[][] }) {
  return (
    <div className="-mx-1 overflow-x-auto">
      <table>
        <thead><tr><th>Name</th><th>Purpose</th><th>Duration</th></tr></thead>
        <tbody>{rows.map((r) => <tr key={r[0]}><td><code>{r[0]}</code></td><td>{r[1]}</td><td>{r[2]}</td></tr>)}</tbody>
      </table>
    </div>
  );
}

export function CookiesBody() {
  return (
    <>
      <TranslationNote doc="cookies" />
      <p>The website {COMPANY.site} stores small records in your browser — cookies and localStorage. Some of them are needed for the cart to work; others help evaluate advertising.</p>

      <Section id="what" title="1. What they are">
        <p>Cookies and localStorage are records that a website leaves in your browser and reads on your next visits. They do not contain passwords or card details.</p>
      </Section>

      <Section id="needed" title="2. Necessary — always on">
        <p>Without them, your cart and favourites will not be saved. The data stays in your browser; it reaches the server only together with an order.</p>
        <Table rows={NEEDED} />
      </Section>

      <Section id="ads" title="3. Advertising">
        <p>The website uses Meta Pixel. It helps us understand which advertising brings in buyers and show it to people who are interested. The pixel in your browser does not receive your name, phone number or email.</p>
        <p>
          When you place an order or an embroidery request, our server also sends this event to Meta via the Conversions API: your phone
          number and email only as an irreversible SHA-256 hash, plus your IP address, browser type, page address and the values of the
          _fbp and _fbc cookies. See section 5 of the Privacy Policy for details.
        </p>
        <Table rows={ADS} />
      </Section>

      <Section id="manage" title="4. How to manage them">
        <ul>
          <li>You can block advertising cookies in your browser settings (blocking third-party cookies) or with a blocker extension — the cart will still work.</li>
          <li>You can limit advertising based on your activity outside Facebook in your Meta account settings.</li>
          <li>Blocking cookies does not stop the server-side order event. To object to your data being sent to Meta, write to us (section 7 of the Privacy Policy).</li>
          <li>If you block all cookies and local storage, the cart will not work.</li>
        </ul>
        <p>How we process personal data is described in the <Link href={lhref("en", "/legal/privacy")}>Privacy Policy</Link>.</p>
      </Section>
    </>
  );
}
