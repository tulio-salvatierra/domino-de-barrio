import type { Metadata } from "next";
import "./globals.css";
import "./fit-table.css";
import "./story.css";

export const metadata: Metadata = {
  title: "Dominó de Barrio",
  description: "Una mesa, cuatro panas. Dominó venezolano con golpes, picardía y aura.",
  icons: {
    icon: "/favicon.svg",
    shortcut: "/favicon.svg",
  },
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="es">
      <body className="antialiased">{children}</body>
    </html>
  );
}
