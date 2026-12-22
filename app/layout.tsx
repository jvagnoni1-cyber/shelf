import type { Metadata, Viewport } from "next";
import "./globals.css";
import { EARLY_INSTALL_SCRIPT } from "../lib/pwa";

export const metadata: Metadata = {
  title: "Shelf — DVD & Blu-ray Catalogue",
  description: "Track, rate and showcase your personal DVD and Blu-ray collection.",
  applicationName: "Shelf",
  manifest: "/manifest.webmanifest",
  appleWebApp: {
    capable: true,
    statusBarStyle: "black-translucent",
    title: "Shelf",
  },
  // Older iPhones only open a home-screen icon as an app with this tag.
  other: { "apple-mobile-web-app-capable": "yes" },
  icons: {
    icon: [
      { url: "/favicon.svg", type: "image/svg+xml" },
      { url: "/icon-192.png", sizes: "192x192", type: "image/png" },
    ],
    shortcut: "/favicon.svg",
    apple: [{ url: "/apple-touch-icon.png", sizes: "180x180", type: "image/png" }],
  },
};

export const viewport: Viewport = {
  themeColor: "#0b0b0d",
};

// Someone with a collection gets their own Home once the app has started:
// marked here first, so the visitors' Home never flashes up before it.
const COLLECTOR_SCRIPT = `try{if(/"status":"owned"/.test(localStorage.getItem("disc-archive:items:v1")||""))document.documentElement.setAttribute("data-collector","")}catch(e){}`;

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" suppressHydrationWarning>
      <head>
        <script dangerouslySetInnerHTML={{ __html: EARLY_INSTALL_SCRIPT }} />
        <script dangerouslySetInnerHTML={{ __html: COLLECTOR_SCRIPT }} />
      </head>
      <body className="antialiased">{children}</body>
    </html>
  );
}
