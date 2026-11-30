import {
    DMSans_300Light,
    DMSans_400Regular,
    DMSans_500Medium,
    DMSans_600SemiBold,
} from "@expo-google-fonts/dm-sans";
import {
    Figtree_300Light,
    Figtree_400Regular,
    Figtree_500Medium,
    Figtree_600SemiBold,
} from "@expo-google-fonts/figtree";
import {
    InterTight_300Light,
    InterTight_400Regular,
    InterTight_500Medium,
    InterTight_600SemiBold,
} from "@expo-google-fonts/inter-tight";
import {
    Manrope_300Light,
    Manrope_400Regular,
    Manrope_500Medium,
    Manrope_600SemiBold,
} from "@expo-google-fonts/manrope";
import {
    Outfit_300Light,
    Outfit_400Regular,
    Outfit_500Medium,
    Outfit_600SemiBold,
} from "@expo-google-fonts/outfit";
import {
    PlusJakartaSans_300Light,
    PlusJakartaSans_400Regular,
    PlusJakartaSans_500Medium,
    PlusJakartaSans_600SemiBold,
} from "@expo-google-fonts/plus-jakarta-sans";
import {
    Rubik_300Light,
    Rubik_400Regular,
    Rubik_500Medium,
    Rubik_600SemiBold,
} from "@expo-google-fonts/rubik";
import {
    Sora_300Light,
    Sora_400Regular,
    Sora_500Medium,
    Sora_600SemiBold,
} from "@expo-google-fonts/sora";
import { Platform } from "react-native";

// ─────────────────────────────────────────────────────────────
// THE ONE LINE TO CHANGE. Pick any name from FONT_SETS below:
//
// "helvetica"     – built in, the classic iPhone look
// "interTight"    – clean, modern, closest to Helvetica
// "dmSans"        – soft and friendly, great numbers
// "outfit"        – round and geometric, very app-like
// "plusJakarta"   – polished and modern
// "figtree"       – warm and easy to read
// "rubik"         – rounded corners, playful
const CURRENT_FONT = "interTight";
// ─────────────────────────────────────────────────────────────

// Hero = the big temperature. Each font needs slightly different spacing.
// If the digits overlap: make letterSpacing less negative (closer to 0).
// If the tops of the digits get cut off: make lineHeight bigger.
type HeroSettings = { letterSpacing: number; lineHeight: number };

// Every Google Font names its weights the same way, so this builds
// the light/regular/medium/bold names from the font's prefix.
// If you don't pass hero settings, it uses the default (-4, 140).
function googleFont(
  prefix: string,
  files: Record<string, any>,
  hero: HeroSettings = { letterSpacing: -4, lineHeight: 140 },
) {
  return {
    names: {
      light: `${prefix}_300Light`,
      regular: `${prefix}_400Regular`,
      medium: `${prefix}_500Medium`,
      bold: `${prefix}_600SemiBold`,
    },
    files,
    hero,
  };
}

const FONT_SETS = {
  helvetica: {
    names: {
      light: Platform.select({
        ios: "HelveticaNeue-Light",
        android: "sans-serif-light",
      }),
      regular: Platform.select({ ios: "HelveticaNeue", android: "sans-serif" }),
      medium: Platform.select({
        ios: "HelveticaNeue-Medium",
        android: "sans-serif-medium",
      }),
      bold: Platform.select({
        ios: "HelveticaNeue-Bold",
        android: "sans-serif",
      }),
    },
    files: {}, // built into the phone, nothing to load
    hero: { letterSpacing: -7.9, lineHeight: 132 },
  },
  interTight: googleFont(
    "InterTight",
    {
      InterTight_300Light,
      InterTight_400Regular,
      InterTight_500Medium,
      InterTight_600SemiBold,
    },
    { letterSpacing: -6, lineHeight: 138 },
  ),
  dmSans: googleFont(
    "DMSans",
    {
      DMSans_300Light,
      DMSans_400Regular,
      DMSans_500Medium,
      DMSans_600SemiBold,
    },
    { letterSpacing: -5, lineHeight: 140 },
  ),
  manrope: googleFont(
    "Manrope",
    {
      Manrope_300Light,
      Manrope_400Regular,
      Manrope_500Medium,
      Manrope_600SemiBold,
    },
    { letterSpacing: -5, lineHeight: 140 },
  ),
  outfit: googleFont("Outfit", {
    Outfit_300Light,
    Outfit_400Regular,
    Outfit_500Medium,
    Outfit_600SemiBold,
  }),
  plusJakarta: googleFont(
    "PlusJakartaSans",
    {
      PlusJakartaSans_300Light,
      PlusJakartaSans_400Regular,
      PlusJakartaSans_500Medium,
      PlusJakartaSans_600SemiBold,
    },
    { letterSpacing: -5, lineHeight: 142 },
  ),
  sora: googleFont(
    "Sora",
    { Sora_300Light, Sora_400Regular, Sora_500Medium, Sora_600SemiBold },
    { letterSpacing: -2, lineHeight: 145 },
  ),
  figtree: googleFont("Figtree", {
    Figtree_300Light,
    Figtree_400Regular,
    Figtree_500Medium,
    Figtree_600SemiBold,
  }),
  rubik: googleFont(
    "Rubik",
    { Rubik_300Light, Rubik_400Regular, Rubik_500Medium, Rubik_600SemiBold },
    { letterSpacing: -3, lineHeight: 140 },
  ),
};

const activeSet = FONT_SETS[CURRENT_FONT as keyof typeof FONT_SETS];

// What every screen uses: FONTS.light, FONTS.regular, FONTS.medium, FONTS.bold
export const FONTS = activeSet.names;

// The big temperature's spacing for the chosen font
export const HERO = activeSet.hero;

// Only the chosen font's files, so the root layout loads just what's needed
export const FONT_FILES = activeSet.files;
