"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

type Props = { signedIn: boolean; isModerator: boolean };

const linkClass = (active: boolean) =>
  active
    ? "font-medium text-neutral-900 underline decoration-red-700 decoration-2 underline-offset-4"
    : "hover:text-neutral-900";

export default function NavLinks({ signedIn, isModerator }: Props) {
  const pathname = usePathname();
  const isActive = (href: string) =>
    href === "/" ? pathname === "/" : pathname === href || pathname.startsWith(`${href}/`);

  const item = (href: string, label: string, className = "") => (
    <Link
      href={href}
      aria-current={isActive(href) ? "page" : undefined}
      className={`${linkClass(isActive(href))} ${className}`}
    >
      {label}
    </Link>
  );

  return (
    <nav aria-label="Main" className="flex flex-wrap items-center gap-4 text-sm text-neutral-700">
      {item("/", "Browse")}
      {signedIn && (
        <>
          {item("/listings/new", "Sell")}
          {item("/me/listings", "My listings")}
          {item("/me/spots", "Pickup spots")}
          {item("/me/deals", "My deals")}
          {isModerator && item("/mod", "Moderation", "text-red-700 hover:text-red-800")}
        </>
      )}
    </nav>
  );
}
