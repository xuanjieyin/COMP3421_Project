"use client";

import {
  Bell,
  Handshake,
  House,
  LogIn,
  MessageCircle,
  Package,
  Plus,
  Shield,
  UserPlus,
  type LucideIcon,
} from "lucide-react";
import Link from "next/link";
import { usePathname } from "next/navigation";

type Props = {
  signedIn: boolean;
  isModerator: boolean;
  unreadCount: number;
  chatUnreadCount: number;
};

const linkClass = (active: boolean) =>
  active
    ? "font-medium text-neutral-900 underline decoration-red-700 decoration-2 underline-offset-4"
    : "hover:text-neutral-900";

export default function NavLinks({
  signedIn,
  isModerator,
  unreadCount,
  chatUnreadCount,
}: Props) {
  const pathname = usePathname();
  const isActive = (href: string) =>
    href === "/" ? pathname === "/" : pathname === href || pathname.startsWith(`${href}/`);

  const item = (href: string, label: string, className = "", badgeCount = 0) => (
    <Link
      href={href}
      aria-current={isActive(href) ? "page" : undefined}
      className={`${linkClass(isActive(href))} ${className} inline-flex items-center gap-1`}
    >
      {label}
      {badgeCount > 0 && (
        <span className="rounded-full bg-red-700 px-1.5 text-[10px] font-semibold leading-4 text-white">
          {badgeCount > 9 ? "9+" : badgeCount}
        </span>
      )}
    </Link>
  );

  return (
    <>
      <nav aria-label="Main" className="hidden flex-wrap items-center gap-4 text-sm text-neutral-700 lg:flex">
        {item("/", "Browse")}
        {signedIn &&
          (isModerator ? (
            item("/mod", "Moderation", "text-red-700 hover:text-red-800")
          ) : (
            <>
              {item("/listings/new", "Sell")}
              {item("/me/chats", "Chats", "", chatUnreadCount)}
              {item("/me/listings", "My listings")}
              {item("/me/spots", "Meetup locations")}
              {item("/me/deals", "My deals")}
            </>
          ))}
      </nav>

      <nav
        aria-label="Mobile main"
        className="fixed inset-x-0 bottom-0 z-40 flex border-t border-neutral-200 bg-white/95 px-1 pb-[env(safe-area-inset-bottom)] shadow-[0_-2px_12px_rgba(0,0,0,0.06)] backdrop-blur lg:hidden"
      >
        {signedIn ? (
          isModerator ? (
            <>
              {mobileItem("/", "Browse", House)}
              {mobileItem("/mod", "Mod", Shield)}
              {mobileItem("/notifications", "Alerts", Bell, unreadCount)}
            </>
          ) : (
            <>
              {mobileItem("/", "Browse", House)}
              {mobileItem("/listings/new", "Sell", Plus)}
              {mobileItem("/me/chats", "Chats", MessageCircle, chatUnreadCount)}
              {mobileItem("/me/listings", "Listings", Package)}
              {mobileItem("/me/deals", "Deals", Handshake)}
              {mobileItem("/notifications", "Alerts", Bell, unreadCount)}
            </>
          )
        ) : (
          <>
            {mobileItem("/", "Browse", House)}
            {mobileItem("/login", "Sign in", LogIn)}
            {mobileItem("/register", "Join", UserPlus)}
          </>
        )}
      </nav>
    </>
  );

  function mobileItem(
    href: string,
    label: string,
    Icon: LucideIcon,
    badgeCount = 0,
  ) {
    const active = isActive(href);
    return (
      <Link
        key={href}
        href={href}
        aria-current={active ? "page" : undefined}
        className={`flex min-w-0 flex-1 flex-col items-center justify-center gap-1 px-1 py-2 text-[10px] font-medium ${
          active ? "text-red-700" : "text-neutral-600 hover:text-neutral-900"
        }`}
      >
        <span className="relative">
          <Icon className="h-5 w-5" aria-hidden />
          {badgeCount > 0 && (
            <span
              aria-hidden
              className="absolute -right-2 -top-1 min-w-4 rounded-full bg-red-700 px-1 text-center text-[9px] font-semibold leading-4 text-white"
            >
              {badgeCount > 9 ? "9+" : badgeCount}
            </span>
          )}
        </span>
        <span>{label}</span>
      </Link>
    );
  }
}
