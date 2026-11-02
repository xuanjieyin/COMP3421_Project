const priceFormatter = new Intl.NumberFormat("en-HK", {
  style: "currency",
  currency: "HKD",
  maximumFractionDigits: 0,
});

const dateFormatter = new Intl.DateTimeFormat("en-HK", {
  dateStyle: "medium",
  timeStyle: "short",
  timeZone: "Asia/Hong_Kong",
});

export function formatPrice(dollars: number): string {
  return priceFormatter.format(dollars);
}

export function formatWindow(start: Date, end: Date): string {
  return `${dateFormatter.format(start)} – ${dateFormatter.format(end)}`;
}

export function formatDate(value: Date): string {
  return dateFormatter.format(value);
}

export function daysLeft(expiresAt: Date): number {
  return Math.max(0, Math.ceil((expiresAt.getTime() - Date.now()) / 86_400_000));
}
