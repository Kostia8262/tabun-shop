import Link from "next/link";
import { COMPANY, HAS_EMAIL, COMPANY_EN as SELLER_EN } from "@/lib/company";
import { lhref } from "@/lib/i18n";
import { Section, type TocItem } from "@/components/InfoPage";

const l = (path: string) => lhref("en", path);

/** Пометка «переклад для зручності» з посиланням на українську редакцію. */
export function TranslationNote({ doc }: { doc: string }) {
  return (
    <p>
      <i>
        This is an English translation for convenience. In case of any discrepancy, the{" "}
        <Link href={`/legal/${doc}`} hrefLang="uk">Ukrainian version</Link> prevails.
      </i>
    </p>
  );
}

export const offerToc: TocItem[] = [
  { id: "terms", title: "1. Definitions" },
  { id: "subject", title: "2. Subject of the contract" },
  { id: "acceptance", title: "3. How the contract is concluded" },
  { id: "goods", title: "4. Goods and price" },
  { id: "payment", title: "5. Payment" },
  { id: "delivery", title: "6. Delivery" },
  { id: "custom", title: "7. Custom embroidery" },
  { id: "return", title: "8. Exchanges and returns" },
  { id: "warranty", title: "9. Quality and claims" },
  { id: "liability", title: "10. Liability" },
  { id: "data", title: "11. Personal data" },
  { id: "final", title: "12. Other terms" },
  { id: "seller", title: "13. Seller details" },
];

export function OfferBody() {
  return (
    <>
      <TranslationNote doc="offer" />
      <p>
        This document is a public proposal (offer) by {SELLER_EN.seller} (the “Seller”) to conclude a distance sale contract for goods
        through the website {COMPANY.site} (the “Website”). By placing an order, you agree to the terms below.
      </p>

      <Section id="terms" title="1. Definitions">
        <ul>
          <li><b>Buyer</b> — an individual who places an order on the Website for personal needs.</li>
          <li><b>Goods</b> — denim jackets and other embroidered items presented on the Website.</li>
          <li><b>Ready-made goods</b> — an item that has already been sewn and embroidered and is in stock in the stated size.</li>
          <li><b>Custom embroidery</b> — an item or embroidery that the Seller makes to the Buyer’s individual sketch, photo or wishes.</li>
          <li><b>Order</b> — the Buyer’s request to purchase Goods, placed on the Website, by phone or via a messenger.</li>
        </ul>
      </Section>

      <Section id="subject" title="2. Subject of the contract">
        <p>The Seller transfers the Goods into the Buyer’s ownership, and the Buyer pays for and accepts them on the terms of this offer. The contract is concluded in Ukrainian.</p>
      </Section>

      <Section id="acceptance" title="3. How the contract is concluded">
        <ol>
          <li>The Buyer chooses the Goods and size, adds them to the cart and fills in the checkout form: name, phone number, city and branch or delivery address, payment method.</li>
          <li>By clicking the order button — “Place order and pay”, “Place order and pay the prepayment” or “Place order” (the name depends on the payment method), the Buyer accepts this offer. The contract is deemed concluded from the moment the Seller confirms the order by phone, via a messenger or by email.</li>
          <li>If the Goods are no longer available in the chosen size, the Seller notifies the Buyer and offers another size, a similar model, custom embroidery or cancellation of the order.</li>
        </ol>
      </Section>

      <Section id="goods" title="4. Goods and price">
        <ol>
          <li>The embroidery is done on an embroidery machine. Thread and denim shades on screen, placement and small details may differ slightly from the photos on the Website. This is not a defect of the Goods.</li>
          <li>Colours in photos depend on your screen settings. Garment measurements are given in the <Link href={l("/sizes")}>size chart</Link>.</li>
          <li>Prices are stated in hryvnias. The price is fixed when the order is placed and does not change after the order is confirmed.</li>
          <li>Discounts and promo codes apply within the terms of the promotion and cannot be combined unless stated otherwise.</li>
        </ol>
      </Section>

      <Section id="payment" title="5. Payment">
        <ol>
          <li><b>By card online</b> — via a payment service (plata by mono or WayForPay): right after placing the order on the Site, or by a link the Seller sends. The Seller does not receive or store card details.</li>
          <li><b>On delivery</b> — subject to a prepayment of 300 ₴ to the Seller’s account; the Buyer pays the rest by cash on delivery at the carrier’s branch. The money transfer fee is paid by the Buyer at the carrier’s rates (as of the date of this version: Nova Poshta — 20 ₴ + 2% of the amount, Ukrposhta — 15 ₴ + 2% of the amount).</li>
          <li>The 300 ₴ prepayment covers the Seller’s costs of delivering the Goods to the Buyer and back. If the Buyer does not collect the parcel at the branch and it is returned to the Seller, the prepayment is not refunded. If the Buyer receives the Goods, the prepayment is counted towards their price.</li>
          <li>Custom embroidery is paid for after the sketch is approved: 50% prepayment, the rest before dispatch, unless the parties agree otherwise.</li>
          <li>The Seller issues a payment receipt in accordance with the legislation on the use of cash registers (payment transaction recorders).</li>
        </ol>
      </Section>

      <Section id="delivery" title="6. Delivery">
        <ol>
          <li>Delivery within Ukraine — by Nova Poshta (branch, parcel locker, courier) or Ukrposhta (branch). The Buyer chooses the method at checkout.</li>
          <li>The Seller dispatches ready-made goods within 1–2 working days after the order is confirmed (for online payment — after the funds are received).</li>
          <li>Delivery is free for orders from 8 000 ₴; otherwise it is paid by the Buyer at the carrier’s rates.</li>
          <li>The risk of accidental damage to the Goods passes to the Buyer from the moment the parcel is received. When collecting, check the packaging and the Goods; if anything is damaged, draw up a report with the carrier.</li>
        </ol>
        <p>More details on the <Link href={l("/delivery")}>Delivery and payment</Link> page.</p>
      </Section>

      <Section id="custom" title="7. Custom embroidery">
        <ol>
          <li>The Buyer sends an idea, photo or sketch. The Seller prepares a sketch of the embroidery on the item and agrees the thread colours, lead time and price.</li>
          <li>Production time is from 21 days after the sketch is approved and the prepayment is made. The Seller states the exact time when agreeing the order.</li>
          <li>The Buyer guarantees that they have the right to use the images sent (photos, logos, drawings) and that these do not infringe the rights of third parties.</li>
          <li>The Seller may refuse an order if the image breaks the law, infringes the rights of others or cannot be embroidered to a good standard.</li>
          <li>If the embroidery is done on the Buyer’s own item, the Buyer sends it at their own expense. The Seller is not liable for changes caused by the condition of the fabric (wear, defects, shrinkage) that the Seller told the Buyer about before starting work.</li>
        </ol>
      </Section>

      <Section id="return" title="8. Exchanges and returns">
        <ol>
          <li>The Buyer may return or exchange ready-made goods of proper quality within <b>14 days</b> of receipt, provided they have not been worn and their presentable condition, tags and packaging are preserved.</li>
          <li>The cost of returning Goods of proper quality — and, in the case of an exchange, also the cost of delivering Goods in another size — is paid by the Buyer. The Seller refunds the money by the same method used for payment no later than 14 days after receiving the Goods back.</li>
          <li>An item made or embroidered to the Buyer’s individual order cannot be returned or exchanged as goods of proper quality.</li>
          <li>The procedure is described on the <Link href={l("/returns")}>Exchanges and returns</Link> page.</li>
        </ol>
      </Section>

      <Section id="warranty" title="9. Quality and claims">
        <ol>
          <li>If the Goods have a defect (faulty sewing, an unravelled embroidery stitch, damaged hardware), the Buyer has the rights provided by the consumer protection legislation of Ukraine: replacement, repair of the defect, a price reduction or a refund.</li>
          <li>The following are not defects: changes caused by improper care (see <Link href={l("/care")}>Embroidery care</Link>), natural fading of denim, mechanical damage during wear.</li>
          <li>Send claims {HAS_EMAIL && <>to {COMPANY.email} or </>}via a messenger with photos and the order number. The Seller replies within 3 working days.</li>
        </ol>
      </Section>

      <Section id="liability" title="10. Liability">
        <p>The parties are liable for non-performance of the contract in accordance with the legislation of Ukraine. The Seller is not liable for delays caused by the carrier or by force majeure, including martial law, air raid alerts and power outages; in such cases the deadlines are extended for the duration of these circumstances.</p>
      </Section>

      <Section id="data" title="11. Personal data">
        <p>The Seller processes the Buyer’s personal data in order to fulfil the order, in accordance with the <Link href={l("/legal/privacy")}>Privacy Policy</Link>.</p>
      </Section>

      <Section id="final" title="12. Other terms">
        <ol>
          <li>The Seller may amend this offer. A new version takes effect from the moment it is published on the Website and does not apply to orders already confirmed.</li>
          <li>The parties resolve disputes through negotiation and, if no agreement is reached, in the manner established by the legislation of Ukraine.</li>
        </ol>
      </Section>

      <Section id="seller" title="13. Seller details">
        <p>
          {SELLER_EN.seller}, {SELLER_EN.registry}<br />
          Taxpayer registration number (RNOKPP): {COMPANY.taxId}<br />
          Address: {SELLER_EN.address}<br />
          IBAN: {COMPANY.iban}<br />
          Bank: {SELLER_EN.bank}<br />
          Phone: <a href={COMPANY.phoneHref}>{COMPANY.phone}</a> · <a href={COMPANY.phone2Href}>{COMPANY.phone2}</a>{HAS_EMAIL && <> · Email: <a href={`mailto:${COMPANY.email}`}>{COMPANY.email}</a></>}
        </p>
      </Section>
    </>
  );
}
