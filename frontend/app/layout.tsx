import type { Metadata } from 'next'
import Script from 'next/script'
import './globals.css'
import { Providers } from './layout-providers'
import LayoutClient from './layout-client'

export const metadata: Metadata = {
  title: 'Meru Logistics',
  description: 'Logistics Management System',
}

export default function RootLayout({
  children,
}: {
  children: React.ReactNode
}) {
  return (
    <html lang="en" suppressHydrationWarning>
      <body>
        <Script
          id="theme-script"
          strategy="beforeInteractive"
          dangerouslySetInnerHTML={{
            __html: `
              (function() {
                function getTheme() {
                  const saved = localStorage.getItem('theme');
                  if (saved === 'light' || saved === 'dark') return saved;
                  if (saved === 'system' || !saved) {
                    return window.matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light';
                  }
                  return 'light';
                }
                const theme = getTheme();
                if (theme === 'dark') {
                  document.documentElement.classList.add('dark');
                } else {
                  document.documentElement.classList.remove('dark');
                }
              })();
            `,
          }}
        />
        <Providers>
          <LayoutClient>{children}</LayoutClient>
        </Providers>
      </body>
    </html>
  )
}

