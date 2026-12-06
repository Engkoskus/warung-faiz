export const LOYALTY_POINTS_PER_THOUSAND = 10;
export const LOYALTY_REDEEM_STEP = 100;
export const LOYALTY_DISCOUNT_PER_STEP = 1_000;

export function pointsForSpend(amount: number): number {
  return (
    Math.floor(Math.max(0, Math.floor(amount)) / 1_000) *
    LOYALTY_POINTS_PER_THOUSAND
  );
}

export function maxRedeemablePoints(
  balance: number,
  subtotal: number
): number {
  const pointsCappedBySubtotal =
    Math.floor(Math.max(0, Math.floor(subtotal)) / LOYALTY_DISCOUNT_PER_STEP) *
    LOYALTY_REDEEM_STEP;
  return (
    Math.floor(
      Math.min(Math.max(0, Math.floor(balance)), pointsCappedBySubtotal) /
        LOYALTY_REDEEM_STEP
    ) * LOYALTY_REDEEM_STEP
  );
}

export function discountForPoints(points: number): number {
  return (
    Math.floor(Math.max(0, Math.floor(points)) / LOYALTY_REDEEM_STEP) *
    LOYALTY_DISCOUNT_PER_STEP
  );
}
