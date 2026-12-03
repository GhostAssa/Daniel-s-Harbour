import type { Metadata } from "next";
import { Fraunces, JetBrains_Mono } from "next/font/google";
import { SiteHeader } from "@/components/ui/SiteHeader";
import "@/styles/tokens.css";
import "@/styles/base.css";
import styles from "./layout.module.css";

const fraunces = Fraunces({
  variable: "--font-fraunces",
  subsets: ["latin"],
  style: ["normal", "italic"],
  axes: ["opsz"],
  fallback: ["Georgia", "serif"],
});

const jetbrainsMono = JetBrains_Mono({
  variable: "--font-jetbrains-mono",
  subsets: ["latin"],
  fallback: ["ui-monospace", "monospace"],
});

export const metadata: Metadata = {
  title: {
    default: "Daniel Rotimi · Daniel’s Harbour",
    template: "%s · Daniel’s Harbour",
  },
  description:
    "Daniel Rotimi builds machine learning systems for Nigeria, and for people everywhere. Computer Science and AI, University of Ibadan.",
};

// Runs before first paint. Marks <html> when motion is allowed so the static ink network stays hidden
// while the 3D scene loads, instead of flashing and disappearing. Reduced-motion visitors never get it.
const motionScript = `try{if(!matchMedia("(prefers-reduced-motion: reduce)").matches)document.documentElement.dataset.motion="on"}catch(e){}`;

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html
      lang="en"
      className={`${fraunces.variable} ${jetbrainsMono.variable}`}
      suppressHydrationWarning
    >
      <head>
        <script dangerouslySetInnerHTML={{ __html: motionScript }} />
      </head>
      <body>
        <a className={styles.skip} href="#main">
          Skip to content
        </a>
        <SiteHeader />
        <main id="main" className={styles.main}>
          {children}
        </main>
        <footer className={styles.footer}>
          <p>
            Daniel’s Harbour. Code on{" "}
            <a href="https://github.com/GhostAssa">GitHub</a>.
          </p>
        </footer>
      </body>
    </html>
  );
}
