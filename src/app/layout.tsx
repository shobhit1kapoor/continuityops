import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "ContinuityOps",
  description: "Resilient incident agent for TrueFoundry AI Gateway demos"
};

export default function RootLayout({
  children
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  );
}
