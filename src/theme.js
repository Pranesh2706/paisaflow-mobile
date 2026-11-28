// PaisaFlow premium theme: deep black, emerald, a touch of gold.
// Keep the existing keys — every screen reads these.
export const colors = {
  // surfaces (darkest -> lightest)
  bg: "#06090d",
  surface: "#0b1016",
  panel: "#0d1218",
  panelHigh: "#11161d",
  border: "#1c232c",
  borderStrong: "#2a3440",

  // text
  text: "#f2f5f8",
  textSoft: "#c3ccd6",
  muted: "#7d8794",
  faint: "#566170",

  // emerald (brand)
  green: "#2fd39a",
  greenSoft: "#5ee6b4",
  greenBg: "#0f2a22",
  greenDeep: "#143a2e",
  greenBorder: "#2c5a4a",
  onGreen: "#04241a",
  cardText: "#9fd8c2", // soft text on the emerald hero card

  // gold (premium accent — use sparingly: AI, profile, highlights)
  gold: "#d9b56c",
  goldSoft: "#e8cc8f",
  goldBg: "#14110a",
  goldBorder: "#5a4a2a",

  // status
  red: "#f39b9b",
  redBg: "#24131a",
  redBorder: "#5c2a33",
  amber: "#f0b45c",
  amberBg: "#251d0e",
  purple: "#8b86f0",
  purpleBg: "#1a1936",

  overlay: "rgba(0,0,0,0.6)",
};

// expo-linear-gradient colour stops
export const gradients = {
  hero: ["#17543f", "#0f2f25", "#0a1d17"], // balance card
  heroBorder: ["#3c7d66", "#1c3d32"],
  gold: ["#e8cc8f", "#b8914a"],
  ai: ["#1c1708", "#0f0c06"],
  panel: ["#11171e", "#0b1016"],
  fadeBottom: ["rgba(6,9,13,0)", "#06090d"],
};

export const radius = { sm: 10, md: 14, lg: 18, xl: 24, pill: 999 };
export const space = (n) => n * 4;

// Soft depth (iOS uses shadow*, Android uses elevation)
export const shadows = {
  card: {
    shadowColor: "#000",
    shadowOpacity: 0.35,
    shadowRadius: 16,
    shadowOffset: { width: 0, height: 8 },
    elevation: 6,
  },
  glow: {
    shadowColor: "#2fd39a",
    shadowOpacity: 0.35,
    shadowRadius: 18,
    shadowOffset: { width: 0, height: 6 },
    elevation: 8,
  },
  none: { shadowOpacity: 0, elevation: 0 },
};

const num = { fontVariant: ["tabular-nums"] };

export const fonts = {
  // big thin money numbers (balance, totals)
  display: {
    fontSize: 34,
    fontWeight: "300",
    color: colors.text,
    letterSpacing: -1.2,
    ...num,
  },
  amount: { fontSize: 15, fontWeight: "600", color: colors.text, ...num },

  h1: {
    fontSize: 26,
    fontWeight: "700",
    color: colors.text,
    letterSpacing: -0.6,
  },
  h2: {
    fontSize: 19,
    fontWeight: "700",
    color: colors.text,
    letterSpacing: -0.3,
  },
  h3: { fontSize: 15, fontWeight: "600", color: colors.text },
  body: { fontSize: 14, color: colors.text, lineHeight: 20 },
  small: { fontSize: 12, color: colors.muted, lineHeight: 17 },
  tiny: { fontSize: 11, color: colors.muted },
  label: { fontSize: 12, fontWeight: "500", color: colors.textSoft },
  eyebrow: {
    fontSize: 10,
    fontWeight: "600",
    letterSpacing: 1.6,
    color: colors.muted,
  },
};

export const motion = { fast: 120, base: 200, slow: 350 };
