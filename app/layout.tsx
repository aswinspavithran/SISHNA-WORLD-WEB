import type { Metadata, Viewport } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "SISHNA WORLD",
  description:
    "A World of Endless Little Adventures — a premium 3D open-world universe. Created with care by Aswin.",
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  maximumScale: 1,
  userScalable: false,
  themeColor: "#0b0620",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body className="starfield antialiased select-none">{children}</body>
    </html>
  );
}
