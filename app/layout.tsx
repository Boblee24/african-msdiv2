import type { Metadata } from "next";
import { Crimson_Pro, DM_Sans, JetBrains_Mono } from "next/font/google";
import "leaflet/dist/leaflet.css";
import "./globals.css";

const crimsonPro = Crimson_Pro({
  subsets: ["latin"],
  weight: ["400", "600", "700"],
  display: "swap",
  variable: "--font-display",
});

const dmSans = DM_Sans({
  subsets: ["latin"],
  weight: ["300", "400", "500", "600"],
  display: "swap",
  variable: "--font-body",
});

const jetBrainsMono = JetBrains_Mono({
  subsets: ["latin"],
  weight: ["400", "500", "600"],
  display: "swap",
  variable: "--font-mono",
});

export const metadata: Metadata = {
  title: "African MSDI - Temporarily Blocked",
  description:
    "Access to this website is temporarily blocked. Contact the site owner for more information.",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  void children;

  return (
    <html lang="en">
      <body className={`${crimsonPro.variable} ${dmSans.variable} ${jetBrainsMono.variable} bg-ocean-deepest text-text-primary font-body`}>
        <main className="min-h-screen px-6 py-10 flex items-center justify-center">
          <div className="w-full max-w-xl text-center">
            <p className="label-mono mb-4">Access Notice</p>
            <h1 className="font-display text-4xl sm:text-5xl font-bold text-text-primary">
              This website is temporarily blocked.
            </h1>
            <p className="mt-5 text-base sm:text-lg text-text-secondary leading-7">
              Please contact the site owner for further information.
            </p>
            <a
              href="mailto:ayomiposiaborisade6@gmail.com"
              className="mt-8 inline-flex items-center justify-center rounded-md border border-teal-bright/50 bg-ocean-mid px-5 py-3 text-sm font-semibold text-text-primary transition hover:border-teal-bright hover:bg-ocean-surface focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-teal-bright"
            >
              ayomiposiaborisade6@gmail.com
            </a>
          </div>
        </main>
      </body>
    </html>
  );
}
