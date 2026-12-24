import type { Metadata } from "next";
import { Inter, Manrope } from "next/font/google";
import "./globals.css";

const inter = Inter({
  subsets: ["latin"],
  variable: "--font-inter",
  display: "swap",
});

const manrope = Manrope({
  subsets: ["latin"],
  variable: "--font-manrope",
  display: "swap",
});

export const metadata: Metadata = {
  title: "Prompt Studio",
  description: "Turn unfinished thoughts into precise prompts that get better results.",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html
      lang="en"
      className={`${inter.variable} ${manrope.variable} h-full dark`}
      suppressHydrationWarning
    >
      <body className="h-[100dvh] overflow-hidden font-sans text-primary antialiased">
        {children}
      </body>
    </html>
  );
}
