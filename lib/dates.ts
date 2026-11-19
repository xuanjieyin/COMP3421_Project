// One definition of "expired", used by pages and API routes alike.
// Listings are not updated by a scheduled job, so expiry is evaluated on read.

export const isExpired = (date: Date): boolean => date.getTime() < Date.now();

export const daysFromNow = (days: number): Date =>
  new Date(Date.now() + days * 24 * 60 * 60 * 1000);

export const minutesAgo = (minutes: number): number =>
  Date.now() - minutes * 60 * 1000;
