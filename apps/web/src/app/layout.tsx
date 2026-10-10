// Root HTML layout for the web app: global styles and page metadata.
import type { ReactNode } from "react";
import "./globals.css";

export const metadata = { title: "Bajaaj Admin", description: "Bajaaj platform administration" };

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="en">
      <body className="bg-gray-50 text-gray-900 antialiased">{children}</body>
    </html>
  );
}
