export type DpPolicy = "default" | "always" | "none";

export const DP_RATE = 0.5;
export const DP_MIN_SUBTOTAL = 100_000;

export interface DpLine {
  kind: string;
  dpPolicy?: DpPolicy | null;
}

/** Aturan tunggal DP — dipakai oleh form checkout dan server. */
export function isDpRequired(lines: DpLine[], subtotal: number): boolean {
  if (lines.some((line) => line.dpPolicy === "always")) return true;
  return (
    lines.some(
      (line) => (line.dpPolicy ?? "default") === "default" && line.kind === "printing"
    ) && subtotal >= DP_MIN_SUBTOTAL
  );
}

export function dpAmountFor(total: number): number {
  return Math.ceil(total * DP_RATE);
}
