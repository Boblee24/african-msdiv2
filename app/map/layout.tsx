import type { Metadata } from "next";

export const metadata: Metadata = { title: "Chart" };

export default function MapLayout({ children }: { children: React.ReactNode }) {
  return children;
}
