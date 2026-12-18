import type { Metadata } from "next"
import { Outfit } from "next/font/google"

import { ThemeProvider } from "@/components/theme-provider"
import { Toaster } from "@/components/ui/sonner"
import "./globals.css"

const thin = Outfit({
  weight: "200",
  subsets: ["latin"],
  variable: "--font-thin",
  display: "swap",
})

export const metadata: Metadata = {
  title: {
    default: "Khan Medical Center",
    template: "%s · Khan Medical Center",
  },
  description: "Pharmacy inventory and billing for Khan Medical Center.",
  icons: {
    icon: [{ url: "/icon.svg", type: "image/svg+xml" }],
  },
}

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html
      lang="en"
      suppressHydrationWarning
      className={`${thin.variable} h-full antialiased`}
    >
      <body className="min-h-full">
        <ThemeProvider>
          {children}
          <Toaster richColors closeButton />
        </ThemeProvider>
      </body>
    </html>
  )
}
