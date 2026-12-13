import type { Metadata, Viewport } from "next";
import localFont from "next/font/local";
import "lenis/dist/lenis.css";
import "./globals.css";
import { BRAND } from "@/lib/content";
import { SmoothScrollProvider } from "@/components/providers/SmoothScrollProvider";
import { PageTransitionProvider } from "@/components/providers/PageTransition";
import { Navbar } from "@/components/nav/Navbar";

// Self-hosted variable fonts (from @fontsource-variable), so builds need no network.
const bricolage = localFont({
  src: "../fonts/BricolageGrotesque.woff2",
  variable: "--font-bricolage",
  weight: "200 800",
  display: "swap",
});

const fredoka = localFont({
  src: "../fonts/Fredoka.woff2",
  variable: "--font-fredoka",
  weight: "300 700",
  display: "swap",
});

export const metadata: Metadata = {
  title: BRAND.title,
  description: BRAND.description,
};

export const viewport: Viewport = {
  themeColor: "#070709",
  colorScheme: "dark",
  viewportFit: "cover",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="en" className={`${bricolage.variable} ${fredoka.variable} antialiased`}>
      <body className="min-h-dvh">
        <SmoothScrollProvider>
          <PageTransitionProvider>
            <Navbar />
            {children}
          </PageTransitionProvider>
        </SmoothScrollProvider>
      </body>
    </html>
  );
}
