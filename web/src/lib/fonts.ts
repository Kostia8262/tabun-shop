import { Inter, Playfair_Display } from "next/font/google";

export const inter = Inter({ subsets: ["latin", "cyrillic"], variable: "--font-inter", display: "swap" });
export const playfair = Playfair_Display({ subsets: ["latin", "cyrillic"], weight: ["500"], style: ["normal", "italic"], variable: "--font-playfair", display: "swap" });
export const fontVars = `${inter.variable} ${playfair.variable}`;
