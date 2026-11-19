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
        <Nav />
        <main className="mx-auto max-w-5xl px-4 py-6">{children}</main>
        <footer className="mt-12 border-t border-neutral-200 py-6 text-center text-xs text-neutral-500">
          Campus Swap · COMP3421 course project · dummy data only
        </footer>
      </body>
    </html>
  );
}
