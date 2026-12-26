import type { Metadata, Viewport } from "next";
import { Gabarito } from "next/font/google";
import { SITE } from "@/lib/site";
import "./globals.css";

const gabarito = Gabarito({ subsets: ["latin"], variable: "--font-gabarito" });

export const metadata: Metadata = {
  metadataBase: new URL(SITE),
  // "./" is the address of each page, so every page names itself.
  alternates: { canonical: "./" },
  openGraph: { type: "website", siteName: "Botkin", locale: "en", url: "./" },
  twitter: { card: "summary_large_image" },
  applicationName: "Botkin",
  title: "Botkin: animated avatars for your bot",
  description: "Pick one of 250 animated bot avatars or design your own, in 3D or flat. See it listen, think and talk, then add it to your React app from npm.",
};

export const viewport: Viewport = {
  themeColor: [
    { media: "(prefers-color-scheme: light)", color: "#f3f5f9" },
    { media: "(prefers-color-scheme: dark)", color: "#171a23" },
  ],
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="en" className={gabarito.variable}>
      <body>{children}</body>
    </html>
  );
}
