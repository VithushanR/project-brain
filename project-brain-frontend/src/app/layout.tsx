import type { Metadata, Viewport } from "next";
import { Fraunces, Manrope } from "next/font/google";
import { TopBrandHeader } from "@/components/TopBrandHeader";
import "./globals.css";

const manrope = Manrope({ subsets: ["latin"], variable: "--font-sans" });
const fraunces = Fraunces({ subsets: ["latin"], variable: "--font-display" });

export const metadata: Metadata = {
  title: { default: "Project Brain", template: "%s | Project Brain" },
  description: "AI project planning workspace",
};
export const viewport: Viewport = { width: "device-width", initialScale: 1, themeColor: "#10131f" };

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="en">
      <body className={`${manrope.variable} ${fraunces.variable}`}>
        <TopBrandHeader />
        <div className="min-h-[calc(100vh-76px)] min-w-0 overflow-x-hidden">
          {children}
        </div>
      </body>
    </html>
  );
}
