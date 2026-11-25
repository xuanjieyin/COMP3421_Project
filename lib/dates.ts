// One definition of "expired", used by pages and API routes alike.
// Listings are not updated by a scheduled job, so expiry is evaluated on read.

export const isExpired = (date: Date): boolean => date.getTime() < Date.now();

export const daysFromNow = (days: number): Date =>
  new Date(Date.now() + days * 24 * 60 * 60 * 1000);

export const minutesAgo = (minutes: number): number =>
  Date.now() - minutes * 60 * 1000;

// "3 d ago" reads faster than a date on a card. Older items keep the date.
export const timeAgo = (date: Date): string => {
  const seconds = Math.max(0, Math.round((Date.now() - date.getTime()) / 1000));
  if (seconds < 60) return "just now";
  const minutes = Math.floor(seconds / 60);
  if (minutes < 60) return `${minutes} min ago`;
  const hours = Math.floor(minutes / 60);
  if (hours < 24) return `${hours} h ago`;
  const days = Math.floor(hours / 24);
  if (days < 7) return `${days} d ago`;
  return date.toLocaleDateString();
};
