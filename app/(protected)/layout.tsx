import type { Metadata } from "next";
import { cookies } from "next/headers";
import { Crimson_Pro, DM_Sans, JetBrains_Mono } from "next/font/google";
import "leaflet/dist/leaflet.css";
import "../globals.css";
import LoginGate from "@/components/LoginGate";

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
  title: "African MSDI - Team Preview",
  description: "A password-protected preview for the African Marine Spatial Data Infrastructure prototype.",
};

export default async function ProtectedLayout({ children }: { children: React.ReactNode }) {
  const cookieStore = await cookies();
  const isAuthorized = cookieStore.get("team_preview_auth")?.value === process.env.PREVIEW_PASSWORD?.trim();

  return (
    <html lang="en">
      <body className={`${crimsonPro.variable} ${dmSans.variable} ${jetBrainsMono.variable} bg-ocean-deepest text-text-primary font-body`}>
        {isAuthorized ? children : <LoginGate />}
      </body>
    </html>
  );
}
