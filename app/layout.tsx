import type { Metadata, Viewport } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "Billora — Your financial world, in one place",
  description: "Understand your finances. Keep every document. Make better decisions.",
  applicationName: "Billora",
  manifest: "/manifest.webmanifest",
  appleWebApp: { capable: true, title: "Billora", statusBarStyle: "default" },
};

export const viewport: Viewport = { themeColor: "#285b43", colorScheme: "light" };

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  );
}
