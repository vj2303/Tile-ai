import type { Metadata } from 'next'
import './globals.css'

export const metadata: Metadata = {
  title: 'Tiles Assistant',
  description: 'AI-powered tiles shop assistant in Hindi & Marathi',
}

export default function RootLayout({
  children,
}: {
  children: React.ReactNode
}) {
  return (
    <html lang="hi">
      <body>{children}</body>
    </html>
  )
}
