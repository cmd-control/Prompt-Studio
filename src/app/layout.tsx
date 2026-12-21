import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "Prompt Studio",
  description: "Turn your rough ideas into clear, professional prompts.",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="en" className="h-full" suppressHydrationWarning>
      <body className="min-h-full bg-canvas text-primary antialiased">
        {children}
      </body>
    </html>
  );
}
