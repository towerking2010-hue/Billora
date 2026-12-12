import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "Billora — Your financial world, in one place",
  description: "Understand your finances. Keep every document. Make better decisions.",
  applicationName: "Billora",
};

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  );
}
