import { Suspense } from "react";
import type { Metadata } from "next";
import { Plus_Jakarta_Sans, Poppins } from "next/font/google";
import RouteScrollbarManager from "@/components/RouteScrollbarManager";
import "./globals.css";

const plusJakartaSans = Plus_Jakarta_Sans({
  subsets: ["latin"],
  variable: "--font-jakarta",
  display: "swap",
});

const poppins = Poppins({
  subsets: ["latin"],
  weight: ["400", "500", "600", "700", "800"],
  variable: "--font-poppins",
  display: "swap",
});

export const metadata: Metadata = {
  title: "spotly — Jelajah Wisata, Restoran & Cafe Radar AI di Indonesia",
  description:
    "Platform kolaboratif bertenaga TRAI AI untuk merencanakan liburan, voting restoran grup, dan menemukan kafe WFC terbaik dari Sabang sampai Merauke.",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html
      lang="id"
      className={`${plusJakartaSans.variable} ${poppins.variable} h-full antialiased`}
    >
      <body className="min-h-full flex flex-col bg-[#F8FAFC] text-[#0F172A] font-sans selection:bg-[#EEF2FF] selection:text-[#4F46E5]">
        <Suspense fallback={null}>
          <RouteScrollbarManager />
        </Suspense>
        {children}
      </body>
    </html>
  );
}
