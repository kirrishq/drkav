import type { PriceItem } from "@drkav/content-contracts";

/** Use the same price collection rendered inside the operation, never a separate zone price. */
export function getUltrakorMinimumPriceLabel(prices: readonly PriceItem[]): string {
  const amounts = prices.flatMap((price) => {
    const amount = price.type === "range"
      ? price.minAmount
      : price.type === "fixed" || price.type === "from" ? price.amount : undefined;

    return typeof amount === "number" && Number.isFinite(amount) && amount > 0 ? [amount] : [];
  });

  return amounts.length ? `От ${Math.min(...amounts).toLocaleString("ru-RU")} ₽` : "Цена по запросу";
}
