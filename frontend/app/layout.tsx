import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "Syncad",
  description: "Mechatronic version control for hardware teams.",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  );
}
