import type { Metadata, Viewport } from "next";
import { Be_Vietnam_Pro, Playfair_Display } from "next/font/google";
import type { ReactNode } from "react";
import { getSiteContext } from "@/lib/site";
import "./globals.css";

// Font tự host qua next/font (tải lúc build, không gọi Google Fonts khi chạy) – subset tiếng Việt.
const heading = Playfair_Display({
  subsets: ["latin", "vietnamese"],
  weight: ["500", "600"],
  style: ["normal", "italic"],
  variable: "--font-heading",
  display: "swap",
});
const body = Be_Vietnam_Pro({
  subsets: ["latin", "vietnamese"],
  weight: ["400", "500", "600", "700"],
  variable: "--font-body",
  display: "swap",
});

export const viewport: Viewport = {
  themeColor: "#fbf8f2",
  viewportFit: "cover",
};

export async function generateMetadata(): Promise<Metadata> {
  const { siteName, siteUrl, allowIndex } = await getSiteContext();
  return {
    metadataBase: new URL(siteUrl),
    title: { default: siteName, template: `%s | ${siteName}` },
    applicationName: siteName,
    robots: allowIndex ? { index: true, follow: true } : { index: false, follow: false },
    openGraph: { locale: "vi_VN", type: "website", siteName },
    formatDetection: { telephone: false },
  };
}

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="vi" className={`${heading.variable} ${body.variable}`}>
      <body>{children}</body>
    </html>
  );
}
