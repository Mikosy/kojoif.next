import type { Metadata, Viewport } from "next";
import Script from "next/script";
import { Plus_Jakarta_Sans, Geist_Mono } from "next/font/google";
import "./globals.css";

const jakarta = Plus_Jakarta_Sans({
  variable: "--font-jakarta",
  subsets: ["latin"],
});

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
});

const BASE_URL = process.env.NEXT_PUBLIC_APP_URL ?? "http://localhost:3000";

// Fallback meta tags. Each page overrides these with buildMetadata() from lib/seo.ts.
export const metadata: Metadata = {
  metadataBase: new URL(BASE_URL),
  title: "kojoif | Run your rental properties after the listing",
  description:
    "kojoif helps landlords manage houses, rooms, tenant applications, leases, rent, repairs and documents in one place, with a portal for tenants.",
  applicationName: "kojoif",
  appleWebApp: { capable: true, title: "kojoif", statusBarStyle: "default" },
  icons: {
    icon: [
      { url: "/icons/icon-192.png", sizes: "192x192", type: "image/png" },
      { url: "/icons/icon-512.png", sizes: "512x512", type: "image/png" },
    ],
    apple: "/icons/apple-touch-icon.png",
  },
  openGraph: {
    siteName: "kojoif",
    type: "website",
    title: "kojoif | Run your rental properties after the listing",
    description:
      "Houses, rooms, leases, rent collection, repairs and documents in one calm place.",
  },
};

export const viewport: Viewport = {
  themeColor: "#17575c",
  width: "device-width",
  initialScale: 1,
  viewportFit: "cover",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html
      lang="en"
      className={`${jakarta.variable} ${geistMono.variable} h-full antialiased`}
    >
      <body className="min-h-full flex flex-col">
        {children}
        <Script id="register-sw" strategy="afterInteractive">
          {`if ("serviceWorker" in navigator) { navigator.serviceWorker.register("/sw.js").catch(function () {}); }`}
        </Script>
      </body>
    </html>
  );
}