import type { Metadata } from "next";
import "./globals.css";
import Nav from "@/components/Nav";

export const metadata: Metadata = {
  title: "Campus Swap — a second-hand marketplace for PolyU",
  description:
    "Buy and sell textbooks, laptops and hall furniture on campus. PolyU students only.",
};

export default function RootLayout({
  children,
}: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="en">
      <body>
        <a
          href="#main"
          className="sr-only focus:not-sr-only focus:absolute focus:left-4 focus:top-4 focus:z-50 focus:rounded-md focus:bg-neutral-900 focus:px-4 focus:py-2 focus:text-sm focus:text-white"
        >
          Skip to content
        </a>
        <Nav />
        <main id="main" className="mx-auto max-w-5xl px-4 py-6 pb-24 lg:pb-6">{children}</main>
        <footer className="mt-12 border-t border-neutral-200 pb-24 pt-6 text-center text-xs text-neutral-500 lg:pb-6">
          <p>Campus Swap · COMP3421 course project · dummy data only</p>
          <p className="mt-1">Pickups happen at fixed spots on and around the PolyU campus.</p>
        </footer>
      </body>
    </html>
  );
}
