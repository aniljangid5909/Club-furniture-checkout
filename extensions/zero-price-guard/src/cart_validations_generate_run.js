// @ts-check

/**
 * Club Furniture: $0 order protection.
 *
 * Bots add $0 "collection parent" products (price $0, no inventory tracking)
 * through /cart/add.js or direct checkout links and complete checkout.
 * This blocks checkout when the cart has NO priced line (only $0 lines) or the cart total is $0.
 * A $0 line next to a priced product is allowed (Anil, 5 Dec 2026), which also covers
 * Bold Product Options $0 upgrade lines.
 *
 * - Runs only on checkout steps (CHECKOUT_INTERACTION / CHECKOUT_COMPLETION),
 *   so normal add-to-cart (incl. Bold Product Options adding upgrade lines one
 *   by one through /cart/add.js) is never interrupted.
 *
 * @typedef {import("../generated/api").CartValidationsGenerateRunInput} CartValidationsGenerateRunInput
 * @typedef {import("../generated/api").CartValidationsGenerateRunResult} CartValidationsGenerateRunResult
 */

export const ZERO_PRICE_MESSAGE =
  "This item can't be ordered online. Please call us or choose a product from the collection.";

const CHECKOUT_STEPS = ["CHECKOUT_INTERACTION", "CHECKOUT_COMPLETION"];

/** @param {string | number | null | undefined} amount */
function isZero(amount) {
  return Number(amount ?? 0) <= 0;
}

/**
 * @param {CartValidationsGenerateRunInput} input
 * @returns {CartValidationsGenerateRunResult}
 */
export function cartValidationsGenerateRun(input) {
  const step = input.buyerJourney?.step;
  if (!step || !CHECKOUT_STEPS.includes(step)) {
    return { operations: [] };
  }

  const lines = input.cart.lines || [];
  // Anil (5 Dec 2026): a $0 line next to a priced product is fine. Block only a cart
  // with no priced line at all (bots add $0 collection parents only), or a $0 total.
  const hasPricedLine = lines.some((line) => !isZero(line.cost.amountPerQuantity.amount));
  const zeroTotal = lines.length > 0 && isZero(input.cart.cost.totalAmount.amount);

  if (lines.length === 0 || (hasPricedLine && !zeroTotal)) {
    return { operations: [] };
  }

  return {
    operations: [
      {
        validationAdd: {
          errors: [{ message: ZERO_PRICE_MESSAGE, target: "$.cart" }],
        },
      },
    ],
  };
}
