import '@shopify/ui-extensions/preact';
import {render} from 'preact';

// 30-day header banner — purchase.checkout.header.render-after
//
// One image holding all four blocks, as on the old three-page checkout (Jeff, 2 Nov 2026):
// a single row on desktop, a 2×2 box on mobile. Replaces the old app's "image" block, which
// spreads four separate images across the wide header. Same container-query pattern as the
// trust strip.

const BP = 600; // px

// Sharper artwork from Anil (3 Nov 2026). width= asks Shopify's CDN for a smaller copy, about 2× display size.
const DESKTOP_IMAGE =
  'https://cdn.shopify.com/s/files/1/1971/0317/files/ChatGPT_Image_Oct_1_2026_08_25_48_AM.png?v=1790823448&width=1200';
const MOBILE_IMAGE =
  'https://cdn.shopify.com/s/files/1/1971/0317/files/ChatGPT_Image_Oct_1_2026_08_33_16_AM.png?v=1790823866&width=800';

// Same artwork the old block opened on tap: the full guarantee and terms the FREE* points to.
const POPUP_IMAGE = 'https://cdn.shopify.com/s/files/1/1971/0317/files/cf-30day-guarantee-popup.jpg';

const POPUP_ALT =
  'Club Furniture exclusive Comfort, Quality and Satisfaction guarantee and 30-day in-home trial terms and conditions. Questions? Call toll free 1-888-378-8383.';

const ALT =
  "Try it in your own home for 30 days. Like it? Keep it and enjoy! Don't like it? Return it for free. Mistake-free ordering.";

// $0 order protection (Anil, 5 Dec 2026): bots open checkout with $0 collection parents.
// When checkout has a $0 line, empty the WHOLE cart so nothing can be ordered, and show a
// "Continue shopping" link to the homepage. Same rule as the zero-price-guard validation function:
// a $0 Bold upgrade line (_boldBuilderId) is fine when the cart also has a priced, non-Bold product.
// The validation function stays the server-side block; this is the visible "freeze" on top.
const ZERO_MSG = "This item can't be ordered online. Please call us or choose a product from the collection.";

type Line = (typeof shopify.lines.value)[number];

let clearing = false;
let clearedOnce = false;

function isBold(line: Line) {
  return line.attributes.some((a) => a.key === '_boldBuilderId' && !!a.value);
}

function hasZeroLine(lines: Line[]) {
  const pricedMain = lines.some((l) => !isBold(l) && l.cost.totalAmount.amount > 0);
  return lines.some((l) => l.cost.totalAmount.amount <= 0 && !(isBold(l) && pricedMain));
}

async function clearCart() {
  if (clearing) return;
  clearing = true;
  try {
    if (!shopify.instructions.value.lines.canRemoveCartLine) return;
    // Line ids change after every cart change, so always remove the first current line.
    for (let i = 0; i < 50 && shopify.lines.value.length; i++) {
      const line = shopify.lines.value[0];
      const res = await shopify.applyCartLinesChange({type: 'removeCartLine', id: line.id, quantity: line.quantity});
      if (res.type === 'error') break;
    }
  } finally {
    clearing = false;
  }
}

function ZeroPriceNotice() {
  const lines = shopify.lines.value;
  if (hasZeroLine(lines)) {
    clearedOnce = true;
    clearCart();
  }
  if (!clearedOnce) return null;
  return (
    <s-banner tone="critical" heading="Your cart has been cleared">
      <s-stack gap="small-200">
        <s-text>{ZERO_MSG}</s-text>
        <s-link href={shopify.shop.storefrontUrl || '/'}>Continue shopping</s-link>
      </s-stack>
    </s-banner>
  );
}

function HeaderBanner() {
  return (
    <s-stack>
      <ZeroPriceNotice />
      <s-clickable
        command="--show"
        commandFor="guarantee-modal"
        accessibilityLabel="View our 30-day guarantee and terms"
      >
        <s-query-container>
          <s-stack display={`@container (inline-size > ${BP}px) none, auto`} alignItems="center">
            <s-image src={MOBILE_IMAGE} alt={ALT} inlineSize="auto" />
          </s-stack>
          {/* Capped so it stays close to the old banner's size instead of filling the header. */}
          <s-stack display={`@container (inline-size > ${BP}px) auto, none`} maxInlineSize="600px">
            <s-image src={DESKTOP_IMAGE} alt={ALT} inlineSize="auto" />
          </s-stack>
        </s-query-container>
      </s-clickable>

      {/* Close via the modal's built-in X (top-right) — no separate Close button. */}
      <s-modal id="guarantee-modal" accessibilityLabel="30-day guarantee and terms">
        <s-image src={POPUP_IMAGE} alt={POPUP_ALT} inlineSize="fill" />
      </s-modal>
    </s-stack>
  );
}

export default function () {
  render(<HeaderBanner />, document.body);
}
