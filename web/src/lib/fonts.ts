import { Cormorant_Garamond, Jost } from "next/font/google";

// Шрифти TABUN (рішення власника 25.12): Cormorant Garamond — заголовки, Jost — текст, меню, кнопки. Обидва з кирилицею.
export const jost = Jost({ subsets: ["latin", "cyrillic"], variable: "--font-jost", display: "swap" });
export const cormorant = Cormorant_Garamond({ subsets: ["latin", "cyrillic"], weight: ["500", "600"], style: ["normal", "italic"], variable: "--font-cormorant", display: "swap" });
export const fontVars = `${jost.variable} ${cormorant.variable}`;
