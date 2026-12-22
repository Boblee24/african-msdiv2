export type NodeCode = "NG" | "KE" | "ZA";

type NodeInfo = {
  code: NodeCode;
  country: string;
  office: string;
  place: string;
  /** Readable on light surfaces and on the chart */
  color: string;
  /** Readable in the dark part of the water column */
  glow: string;
};

export const NODES: NodeInfo[] = [
  { code: "NG", country: "Nigeria", office: "NHA", place: "Lagos", color: "#1c7a40", glow: "#8fe3a0" },
  { code: "KE", country: "Kenya", office: "KMA", place: "Mombasa", color: "#2559bd", glow: "#a5cbff" },
  { code: "ZA", country: "South Africa", office: "SANHO", place: "Cape Town", color: "#bf3527", glow: "#ffb3a6" },
];

export const CSB_COLORS = { validated: "#b4540a", flagged: "#5d6f75", rejected: "#8b1e1e" } as const;
