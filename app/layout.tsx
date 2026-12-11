import type { Metadata, Viewport } from "next";
import { Pixelify_Sans, Silkscreen, Jersey_10 } from "next/font/google";
import "./globals.css";
import { site } from "./content";

// Pixel type throughout: a soft pixel face for reading, a tall arcade face
// for the big headings, and a blocky one for small labels.
const sans = Pixelify_Sans({
  subsets: ["latin"],
  variable: "--font-sans",
  weight: ["400", "600"],
  display: "swap",
});

const heavy = Jersey_10({
  subsets: ["latin"],
  variable: "--font-heavy",
  weight: ["400"],
  display: "swap",
});

const mono = Silkscreen({
  subsets: ["latin"],
  variable: "--font-mono",
  weight: ["400", "700"],
  display: "swap",
});

export const metadata: Metadata = {
  metadataBase: new URL(site.url),
  alternates: { canonical: "/" },
  title: `${site.name} | ${site.role}`,
  description: site.intro,
};

export const viewport: Viewport = {
  themeColor: [
    { media: "(prefers-color-scheme: dark)", color: "#0e100e" },
    { media: "(prefers-color-scheme: light)", color: "#ecebe4" },
  ],
};

// Runs before paint so a saved theme never flashes the wrong colours.
const prefsScript = `try{var d=document.documentElement;d.dataset.theme='dark';d.dataset.colour=localStorage.getItem('colour')||'on';d.dataset.sound=localStorage.getItem('sound')||'on';var m=localStorage.getItem('motion');if(!m&&matchMedia('(prefers-reduced-motion: reduce)').matches)m='paused';d.dataset.motion=m||'on';d.dataset.lit=(matchMedia('(pointer: fine)').matches&&m!=='paused')?'no':'yes'}catch(e){}`;

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html
      lang="en"
      data-theme="dark"
      data-colour="on"
      data-motion="on"
      data-lit="yes"
      className={`${sans.variable} ${mono.variable} ${heavy.variable}`}
      suppressHydrationWarning
    >
      <head>
        <script dangerouslySetInnerHTML={{ __html: prefsScript }} />
      </head>
      <body>{children}</body>
    </html>
  );
}
