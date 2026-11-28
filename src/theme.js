// Same colours as the PaisaFlow website (App.css).
export const colors = {
  bg: "#0b1016",
  surface: "#101720",
  panel: "#131b25",
  panelHigh: "#18232e",
  border: "#25303c",
  borderStrong: "#344251",
  text: "#edf2f7",
  textSoft: "#bdc7d3",
  muted: "#8491a2",
  faint: "#5f6d7e",
  green: "#10b981",
  greenSoft: "#42d5a1",
  greenBg: "#12352e",
  greenDeep: "#123e34",
  red: "#f18c8c",
  redBg: "#382329",
  redBorder: "#6b3540",
  amber: "#fbbf24",
  amberBg: "#3a2f17",
  purple: "#a5a0ff",
  purpleBg: "#29284b",
  onGreen: "#05271e",
};

export const radius = { sm: 8, md: 12, lg: 16, xl: 22 };
export const space = (n) => n * 4;

export const fonts = {
  h1: { fontSize: 26, fontWeight: "800", color: colors.text, letterSpacing: -0.5 },
  h2: { fontSize: 19, fontWeight: "800", color: colors.text },
  h3: { fontSize: 15, fontWeight: "700", color: colors.text },
  body: { fontSize: 14, color: colors.text },
  small: { fontSize: 12, color: colors.muted },
  tiny: { fontSize: 11, color: colors.muted },
  eyebrow: { fontSize: 10, fontWeight: "700", letterSpacing: 1.3, color: colors.muted },
};
