import type { Metadata } from "next";
import Link from "next/link";
import "./globals.css";

export const metadata: Metadata = {
  title: {
    default: "Campus Swap",
    template: "%s · Campus Swap",
  },
  description:
    "A second-hand marketplace that only PolyU students can use, and only on campus.",
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="en">
      <body className="flex min-h-screen flex-col">
        <a
          href="#main"
          className="sr-only focus:not-sr-only focus:absolute focus:left-4 focus:top-4 focus:z-50 focus:rounded focus:bg-white focus:px-4 focus:py-2"
        >
          Skip to content
        </a>
        <SiteHeader />
        <main id="main" className="mx-auto w-full max-w-5xl flex-1 px-4 py-8">
          {children}
        </main>
        <SiteFooter />
      </body>
    </html>
  );
}

function SiteHeader() {
  return (
    <header className="border-b border-neutral-200 bg-white">
      <div className="mx-auto flex w-full max-w-5xl items-center justify-between gap-4 px-4 py-3">
        <Link href="/" className="flex items-center gap-2 font-bold">
          <span className="grid h-8 w-8 place-items-center rounded-lg bg-campus text-white">
            CS
          </span>
          Campus Swap
        </Link>
        <nav aria-label="Main" className="flex items-center gap-1 text-sm">
          <Link className="rounded-lg px-3 py-2 hover:bg-neutral-100" href="/listings">
            Browse
          </Link>
          <Link className="rounded-lg px-3 py-2 hover:bg-neutral-100" href="/dashboard">
            My deals
          </Link>
          <Link className="btn-primary" href="/listings/new">
            Post an item
          </Link>
        </nav>
      </div>
    </header>
  );
}

function SiteFooter() {
  return (
    <footer className="border-t border-neutral-200 bg-white">
      <p className="mx-auto w-full max-w-5xl px-4 py-6 text-sm text-neutral-500">
        Campus Swap · PolyU students only · Trust comes from the campus, not from a
        follower count.
      </p>
    </footer>
  );
}
