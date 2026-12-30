// Paleta tomada del logo: verde salvia, dorado hilo y café.
export const colors = {
  primary: "#456B5C",
  primarySoft: "#E4EDE8",
  accent: "#C9973F",
  background: "#FAF7F2",
  card: "#FFFFFF",
  border: "#E8E0D5",
  borderStrong: "#CFC4B5",
  text: "#33271F",
  textMuted: "#75665A",
  error: "#B3402F",
  overlay: "rgba(51, 39, 31, 0.55)",
};

export const estadoColors: Record<string, { bg: string; text: string }> = {
  Recibido: { bg: "#E3EBF3", text: "#33587D" },
  "En proceso": { bg: "#FBEFD5", text: "#7D560F" },
  "En confección": { bg: "#FBEFD5", text: "#7D560F" },
  "En terminación": { bg: "#EFE6F5", text: "#6A4485" },
  Completado: { bg: "#DFEFE3", text: "#2C6540" },
};

/** Colores del aviso de entrega. */
export const plazoColors = {
  atrasado: { bg: "#F8E1DC", text: "#96301F" },
  proximo: { bg: "#FBEFD5", text: "#7D560F" },
  conTiempo: { bg: "#E4EDE8", text: "#456B5C" },
};

export const breakpoints = { tablet: 700, desktop: 1024, table: 1200 };
