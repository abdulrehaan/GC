import type { Metadata, Viewport } from "next";
import { Bricolage_Grotesque, Instrument_Sans } from "next/font/google";
import "./globals.css";

const bricolage = Bricolage_Grotesque({ subsets: ["latin"], variable: "--font-bricolage" });
const instrument = Instrument_Sans({ subsets: ["latin"], variable: "--font-instrument" });

const title = "GenCopy: name the product, get the ad";
const description = "Write social posts, product descriptions, emails and ad slogans from a short brief, with an image to match.";

export const metadata: Metadata = {
  metadataBase: new URL("https://gencopy-studio.vercel.app"), // Link previews need the full address
  title,
  description,
  openGraph: { title, description, url: "/", siteName: "GenCopy", type: "website" },
  twitter: { card: "summary_large_image", title, description },
};

export const viewport: Viewport = { themeColor: "#edf1f9" };

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" className={`${bricolage.variable} ${instrument.variable}`}>
      <body>{children}</body>
    </html>
  );
}
