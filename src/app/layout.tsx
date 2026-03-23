import ThemeScript from '../components/ThemeScript';
import ThemeToggle from '../components/ThemeToggle';
import './globals.css';

export const metadata = {
  title: "EADS | Engelsiz Afet Destek Sistemi",
  description: "Afet durumlarında engelli, yaşlı ve kronik hastalar için özel erişilebilir çağrı ve kriz yönetim sistemi.",
  manifest: "/manifest.json",
  appleWebApp: {
    capable: true,
    statusBarStyle: "black-translucent",
    title: "EADS",
  },
  icons: {
    apple: "/icon-192x192.png",
  }
};

export const viewport = {
  themeColor: "#2563eb",
  width: "device-width",
  initialScale: 1,
  maximumScale: 1,
  userScalable: false,
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode
}) {
  return (
    <html lang="tr">
      <head>
        <ThemeScript />
      </head>
      <body>
        {children}
        <ThemeToggle />
      </body>
    </html>
  )
}
