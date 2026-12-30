import type { Theme } from "@grundtone/core";

type Colors = Partial<Theme["colors"]>;

/** Navy outlines on white. Gold, soft gold and coral are in `styles/app.scss`. */
const light: Colors = {
  primary: "#1b1a2e",
  primaryLight: "#35334f",
  primaryDark: "#35334f",
  onPrimary: "#ffffff",
  secondary: "#f1f3f5",
  secondaryDark: "#e3e6ea",
  success: "#2f9e44",
  successDark: "#23762f",
  error: "#b8283f",
  errorDark: "#b8283f",
  background: "#ffffff",
  backgroundAlt: "#ffffff",
  surface: "#ffffff",
  surfaceAlt: "#f1f3f5",
  surfaceRaised: "#ffffff",
  desk: "#eceef1",
  deskDot: "#d3d7dc",
  titlebarStripe: "#d9dde2",
  text: "#1c2024",
  textSecondary: "#5c636a",
  borderLight: "#d3d7dc",
  borderStrong: "#1b1a2e",
  focus: "#e94560",
  modalBackdrop: "rgba(28, 32, 36, 0.28)",
};

/** The same roles with light outlines on a dark surface. */
const dark: Colors = {
  primary: "#e4e3ee",
  primaryLight: "#ffffff",
  primaryDark: "#c9c7da",
  onPrimary: "#1b1a2e",
  secondary: "#2a2c31",
  secondaryDark: "#3a3d44",
  error: "#ff8da0",
  errorDark: "#ff8da0",
  background: "#1d1f23",
  backgroundAlt: "#1d1f23",
  surface: "#1d1f23",
  surfaceAlt: "#2a2c31",
  surfaceRaised: "#1d1f23",
  desk: "#141518",
  deskDot: "#2a2c31",
  titlebarStripe: "#3a3d44",
  text: "#f1f1f4",
  textSecondary: "#a9adb5",
  borderLight: "#3a3d44",
  borderStrong: "#e4e3ee",
  focus: "#e94560",
  modalBackdrop: "rgba(0, 0, 0, 0.5)",
};

export const APP_THEME = { light: { colors: light }, dark: { colors: dark } } as {
  light: Partial<Theme>;
  dark: Partial<Theme>;
};
