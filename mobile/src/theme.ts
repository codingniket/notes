import { Platform } from "react-native";

export const colors = {
  background: "#F7F3E5",
  paper: "#FFFDF1",
  ink: "#1E2530",
  coral: "#E86A5B",
  teal: "#347777",
  yellow: "#F6E16F",
  mint: "#D2ECE8",
  blush: "#FFD9D1",
  muted: "#E9E2CF",
  white: "#FFFFFF",
  dangerWash: "#FBE1DD"
};

export const fonts = {
  display: Platform.select({ ios: "Georgia", android: "serif", default: "serif" }),
  body: Platform.select({ ios: "Trebuchet MS", android: "sans-serif", default: "sans-serif" }),
  mono: Platform.select({ ios: "Courier New", android: "monospace", default: "monospace" })
};

export const shadow = {
  shadowColor: colors.ink,
  shadowOffset: { width: 4, height: 5 },
  shadowOpacity: 0.16,
  shadowRadius: 0,
  elevation: 4
};
