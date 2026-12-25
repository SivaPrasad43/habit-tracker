import { Chivo_Mono, Fraunces, Geologica } from "next/font/google";

const geologica = Geologica({
  variable: "--font-geologica",
  subsets: ["latin"],
});

const fraunces = Fraunces({
  variable: "--font-fraunces",
  subsets: ["latin"],
  axes: ["opsz"],
});

const chivoMono = Chivo_Mono({
  variable: "--font-chivo-mono",
  subsets: ["latin"],
});

/** For the `html` element. Defines the fonts that globals.css refers to. */
export const fontVariables = `${geologica.variable} ${fraunces.variable} ${chivoMono.variable}`;
