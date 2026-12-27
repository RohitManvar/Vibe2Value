import type { Metadata, Viewport } from "next";
import { Schibsted_Grotesk } from "next/font/google";
import "./globals.css";

const schibsted = Schibsted_Grotesk({ subsets: ["latin"], variable: "--font-schibsted" });

const title = "Vibe2Value: find creators who fit your brand and sell";
const description =
  "Describe the creator you need in plain words. Vibe2Value ranks creators by how well their content fits and how much they sell.";

export const metadata: Metadata = {
  metadataBase: new URL("https://vibe2-value-rho.vercel.app"),
  title: { default: title, template: "%s | Vibe2Value" },
  description,
  openGraph: { title, description, type: "website", siteName: "Vibe2Value" },
  twitter: { card: "summary_large_image", title, description },
};

export const viewport: Viewport = {
  themeColor: [
    { media: "(prefers-color-scheme: light)", color: "#f3f6f5" },
    { media: "(prefers-color-scheme: dark)", color: "#0c1110" },
  ],
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    // The intro script sets data-intro here before React starts.
    <html lang="en" className={schibsted.variable} suppressHydrationWarning>
      <body>{children}</body>
    </html>
  );
}
