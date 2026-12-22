export type MapThemeId = "ocean" | "streets" | "light" | "dark" | "satellite";

type MapTheme = {
  label: string;
  url: string;
  attribution: string;
  background: string;
  maxZoom: number;
  labelsUrl?: string;
  /** Theme that takes over past maxZoom, where this one has no detail left. */
  closeUp?: MapThemeId;
};

// All Esri: CARTO's basemaps now need an API key and return watermarked tiles without one.
const esri = (service: string) =>
  `https://server.arcgisonline.com/ArcGIS/rest/services/${service}/MapServer/tile/{z}/{y}/{x}`;

export const MAP_THEMES: Record<MapThemeId, MapTheme> = {
  ocean: {
    label: "Ocean floor",
    url: esri("Ocean/World_Ocean_Base"),
    labelsUrl: esri("Ocean/World_Ocean_Reference"),
    attribution: "Tiles &copy; Esri, GEBCO, NOAA, Garmin and others",
    background: "#a9d3dc",
    maxZoom: 10,
    closeUp: "streets",
  },
  streets: {
    label: "Streets",
    url: esri("World_Street_Map"),
    attribution: "Tiles &copy; Esri, HERE, Garmin, OpenStreetMap contributors and others",
    background: "#a9d3dc",
    maxZoom: 17,
  },
  light: {
    label: "Light",
    url: esri("Canvas/World_Light_Gray_Base"),
    labelsUrl: esri("Canvas/World_Light_Gray_Reference"),
    attribution: "Tiles &copy; Esri, HERE, Garmin, OpenStreetMap contributors and others",
    background: "#d8dee0",
    maxZoom: 13,
    closeUp: "streets",
  },
  dark: {
    label: "Dark",
    url: esri("Canvas/World_Dark_Gray_Base"),
    labelsUrl: esri("Canvas/World_Dark_Gray_Reference"),
    attribution: "Tiles &copy; Esri, HERE, Garmin, OpenStreetMap contributors and others",
    background: "#232227",
    maxZoom: 13,
    closeUp: "satellite",
  },
  satellite: {
    label: "Satellite",
    url: esri("World_Imagery"),
    attribution: "Tiles &copy; Esri, Maxar, Earthstar Geographics, and the GIS User Community",
    background: "#0f2a3a",
    maxZoom: 17,
  },
};

export const MAP_THEME_OPTIONS = (Object.keys(MAP_THEMES) as MapThemeId[]).map(
  (id) => ({ value: id, label: MAP_THEMES[id].label }),
);
