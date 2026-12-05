import type { Metadata, Viewport } from "next";
import { Archivo, Onest } from "next/font/google";
import { APP_NAME } from "@/lib/config";
import "./globals.css";

// Body: friendly, round-ish, easy at small sizes.
const onest = Onest({ variable: "--font-onest", subsets: ["latin"] });
// Display: one variable family, squeezed with the width axis for poster headlines.
const archivo = Archivo({ variable: "--font-archivo", subsets: ["latin"], axes: ["wdth"] });

export const metadata: Metadata = {
  title: { default: `${APP_NAME} · Get paid for surveys and games`, template: `%s · ${APP_NAME}` },
  description: "Take surveys, play games and try apps for points. 100 points is $1. Cash out to PayPal from $5.",
  metadataBase: new URL(process.env.NEXT_PUBLIC_SITE_URL || "http://localhost:3000"),
};

export const viewport: Viewport = {
  themeColor: "#0A0A0B",
  width: "device-width",
  initialScale: 1,
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" className={`${onest.variable} ${archivo.variable}`}>
      <body className="min-h-dvh font-sans">{children}</body>
    </html>
  );
}
