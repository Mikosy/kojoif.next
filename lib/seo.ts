import type { Metadata } from "next";

const SITE = "kojoif";
const BASE_URL = process.env.NEXT_PUBLIC_APP_URL ?? "http://localhost:3000";

type SeoInput = {
  title: string;
  description: string;
  path: string;
  noIndex?: boolean;
};

export function buildMetadata({ title, description, path, noIndex }: SeoInput): Metadata {
  const fullTitle = `${title} | ${SITE}`;
  return {
    metadataBase: new URL(BASE_URL),
    title: fullTitle,
    description,
    alternates: { canonical: path },
    robots: noIndex ? { index: false, follow: false } : { index: true, follow: true },
    openGraph: {
      title: fullTitle,
      description,
      url: path,
      siteName: SITE,
      type: "website",
    },
    twitter: { card: "summary", title: fullTitle, description },
  };
}