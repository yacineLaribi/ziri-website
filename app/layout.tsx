import type React from "react"
import type { Metadata } from "next"
import "./globals.css"
import MascotClient from "@/components/MascotClient"

export const metadata: Metadata = {
  title: "ZIRI | Algerian Fashion",
  description:
    "Ziri creates refined Algerian-inspired clothing with modern silhouettes, soft gold tones, and elevated everyday luxury.",
  generator: "v0.app",
  icons: {
    icon: [
      {
        url: "/icon-light-32x32.png",
        media: "(prefers-color-scheme: light)",
      },
      {
        url: "/icon-dark-32x32.png",
        media: "(prefers-color-scheme: dark)",
      },
      {
        url: "/icon.svg",
        type: "image/svg+xml",
      },
    ],
    apple: "/apple-icon.png",
  },
}

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode
}>) {
  return (
    <html lang="en">
      <MascotClient />
      <body>{children}</body>
    </html>
  )
}
