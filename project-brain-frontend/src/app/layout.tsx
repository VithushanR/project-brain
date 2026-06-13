import type { Metadata, Viewport } from "next";
import { Fraunces, Manrope } from "next/font/google";
import { AppSidebar } from "@/components/AppSidebar";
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
        <AppSidebar />
        <div className="min-h-screen min-w-0 overflow-x-hidden md:pl-[268px]">
          <header className="sticky top-0 z-20 flex h-16 items-center justify-between border-b border-white/60 bg-[rgba(246,242,235,.82)] px-5 backdrop-blur-2xl md:hidden">
            <div className="flex items-center gap-2.5"><span className="brand-mark grid size-9 place-items-center rounded-xl text-[10px] font-black text-white">PB</span><span className="text-sm font-extrabold">Project Brain</span></div>
            <span className="signal-pill">AI</span>
          </header>
          {children}
        </div>
      </body>
    </html>
  );
}
