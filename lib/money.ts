export const fmt = (cents: number, cur: string) => new Intl.NumberFormat("en", { style: "currency", currency: cur }).format(cents / 100);
