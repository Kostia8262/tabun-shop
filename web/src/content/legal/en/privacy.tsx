import Link from "next/link";
import { COMPANY, HAS_EMAIL, COMPANY_EN as SELLER_EN } from "@/lib/company";
import { lhref } from "@/lib/i18n";
import { Section, type TocItem } from "@/components/InfoPage";
import { TranslationNote } from "./offer";

const l = (path: string) => lhref("en", path);

export const privacyToc: TocItem[] = [
  { id: "who", title: "1. Who processes the data" },
  { id: "what", title: "2. What data we collect" },
  { id: "why", title: "3. Why" },
  { id: "basis", title: "4. Legal grounds for processing" },
  { id: "share", title: "5. Who we share it with" },
  { id: "keep", title: "6. How long we keep it" },
  { id: "rights", title: "7. Your rights" },
  { id: "security", title: "8. Data protection" },
  { id: "changes", title: "9. Changes to this policy" },
];

export function PrivacyBody() {
  return (
    <>
      <TranslationNote doc="privacy" />
      <p>
        This policy explains what personal data the website {COMPANY.site} collects, why, who it is shared with and how you can control it.
        We act in accordance with the Law of Ukraine “On Personal Data Protection” and collect only what we need to fulfil your order.
      </p>

      <Section id="who" title="1. Who processes the data">
        <p>The controller of personal data is {SELLER_EN.seller}, taxpayer registration number (RNOKPP) {COMPANY.taxId}, address: {SELLER_EN.address}. Contact for data matters: {HAS_EMAIL && <><a href={`mailto:${COMPANY.email}`}>{COMPANY.email}</a>, </>}<a href={COMPANY.phoneHref}>{COMPANY.phone}</a>.</p>
      </Section>

      <Section id="what" title="2. What data we collect">
        <ul>
          <li><b>When you order:</b> first and last name, phone number, email (optional), city, branch or delivery address, payment method, comment.</li>
          <li><b>For custom embroidery:</b> a description of the idea and links to the photo or sketch you send.</li>
          <li><b>When you subscribe:</b> email.</li>
          <li><b>In the customer account:</b> phone number, the ID of your chat with our Telegram bot (to send login codes), as well as the delivery details, favourites and cart you have saved — so they are available on all your devices.</li>
          <li><b>Technical data:</b> IP address (to protect against spam and abuse), landing page, traffic source (utm tags, ad click IDs gclid and fbclid), browser type (User-Agent) and the Meta advertising cookies _fbp and _fbc — to understand which advertising works.</li>
        </ul>
        <p>We do not receive bank card details: payment is accepted by the payment service on its own secure page.</p>
      </Section>

      <Section id="why" title="3. Why">
        <ul>
          <li>to place, confirm and deliver your order and keep you informed of its status;</li>
          <li>to handle an exchange, return or claim;</li>
          <li>to agree the sketch for custom embroidery;</li>
          <li>to let you into your customer account and show your orders;</li>
          <li>to send news and discounts — only if you have subscribed; you can unsubscribe at any time;</li>
          <li>to keep sales records and meet the requirements of tax legislation;</li>
          <li>to evaluate advertising (see the <Link href={l("/legal/cookies")}>Cookie Policy</Link>).</li>
        </ul>
      </Section>

      <Section id="basis" title="4. Legal grounds for processing">
        <p>Performance of the sale contract (<Link href={l("/legal/offer")}>public offer</Link>), your consent (subscription), legal requirements (accounting and taxes) and our legitimate interest — protecting the website from fraud and evaluating advertising.</p>
      </Section>

      <Section id="share" title="5. Who we share it with">
        <ul>
          <li>carriers (Nova Poshta, Ukrposhta) — name, phone number, delivery address;</li>
          <li>the payment service — the amount and order number;</li>
          <li>the hosting provider whose server runs the website;</li>
          <li>Telegram — only the login code that our bot sends to your chat;</li>
          <li>the mailing service on our server — the subscriber’s email, to send emails and process unsubscribes;</li>
          <li>
            Meta Platforms Ireland Ltd. (advertising pixel and Conversions API) — events: page views, placed orders (amount and currency)
            and embroidery requests. Together with an order or request event, our server sends your phone number and email only as an
            irreversible SHA-256 hash — Meta does not see them in plain form and only matches them against its own users’ data — as well
            as your IP address, browser type, page address and the advertising cookies _fbp and _fbc. We do not send your name, delivery
            address or order contents. The purpose is to see which advertising brings in buyers and to show it more relevantly. Meta then
            processes this data under its{" "}
            <a href="https://www.facebook.com/privacy/policy" target="_blank" rel="noopener noreferrer">own policy</a>;
            you can object to this transfer as described in section 7;
          </li>
          <li>public authorities — only in cases expressly provided for by law.</li>
        </ul>
        <p>We do not sell personal data or share it for other parties’ advertising.</p>
      </Section>

      <Section id="keep" title="6. How long we keep it">
        <p>Order data — for as long as tax and accounting rules require, after which it is deleted or anonymised. Subscription email — until you unsubscribe. Technical logs — up to 90 days.</p>
      </Section>

      <Section id="rights" title="7. Your rights">
        <p>You can find out what data we hold about you, correct it, request its deletion, withdraw your consent, object to processing or complain to the Ukrainian Parliament Commissioner for Human Rights.</p>
        <p>Write to us {HAS_EMAIL && <>at <a href={`mailto:${COMPANY.email}`}>{COMPANY.email}</a> or </>}via a messenger (see <Link href={l("/contacts")}>Contacts</Link>). We will reply within <b>10 working days</b> and fulfil the request no later than within <b>30 calendar days</b>.</p>
      </Section>

      <Section id="security" title="8. Data protection">
        <p>The website runs over an encrypted HTTPS connection, only the Seller has access to orders, and backups are stored on a secure server.</p>
      </Section>

      <Section id="changes" title="9. Changes to this policy">
        <p>A new version takes effect from the moment it is published on this page; the date of the version is shown at the top. Cookies are covered separately in the <Link href={l("/legal/cookies")}>Cookie Policy</Link>.</p>
      </Section>
    </>
  );
}
