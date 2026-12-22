import type { Metadata, Viewport } from "next";
import { Alegreya_Sans, JetBrains_Mono } from "next/font/google";
import "leaflet/dist/leaflet.css";
import "./globals.css";
import Nav from "@/components/Nav";
import Water from "@/components/Water";

const sans = Alegreya_Sans({
  subsets: ["latin"],
  weight: ["400", "500", "700", "900"],
  style: ["normal", "italic"],
  display: "swap",
  variable: "--nf-sans",
});

const mono = JetBrains_Mono({
  subsets: ["latin"],
  weight: ["400", "600"],
  display: "swap",
  variable: "--nf-mono",
});

export const metadata: Metadata = {
  title: { default: "African MSDI", template: "%s · African MSDI" },
  description:
    "Prototype of a federated marine spatial data infrastructure for Africa: one chart over the hydrographic data of Nigeria, Kenya and South Africa.",
};

export const viewport: Viewport = { themeColor: "#f1faf6" };

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" className={`${sans.variable} ${mono.variable}`}>
      <body>
        <a href="#main" className="skip-link">Skip to content</a>
        <Water />
        <Nav />
        <main id="main" className="relative z-10">{children}</main>
      </body>
    </html>
  );
}
