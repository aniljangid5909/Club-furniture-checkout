// @ts-check

/**
 * Club Furniture: $0 order protection.
 *
 * Bots add $0 "collection parent" products (price $0, no inventory tracking)
 * through /cart/add.js or direct checkout links and complete checkout.
 * This blocks checkout when any line has a $0 unit price or the cart total is $0.
 *
 * - Runs only on checkout steps (CHECKOUT_INTERACTION / CHECKOUT_COMPLETION),
 *   so normal add-to-cart (incl. Bold Product Options adding upgrade lines one
 *   by one through /cart/add.js) is never interrupted.
 * - No exception for Bold lines: any $0 line blocks (client request, 5 Dec 2026).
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
  // Client (5 Dec 2026): block whenever ANY line is $0, even next to paid items.
  // Paid add-on lines (Bold options) are never $0 (checked on the last 300 orders).
  const badLine = lines.some((line) => isZero(line.cost.amountPerQuantity.amount));

  const zeroTotal = lines.length > 0 && isZero(input.cart.cost.totalAmount.amount);

  if (!badLine && !zeroTotal) {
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
