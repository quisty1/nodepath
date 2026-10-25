import type { Metadata, Viewport } from "next";
import "./globals.css";

export const viewport: Viewport={width:'device-width',initialScale:1,viewportFit:'cover',themeColor:[{media:'(prefers-color-scheme: light)',color:'#f8f9fa'},{media:'(prefers-color-scheme: dark)',color:'#171b19'}]};

export const metadata: Metadata = {
  title: "Nodepath — от фронтэнда к бэкэнду",
  description: "Практический игровой курс Node.js и NestJS для опытного фронтэндера.",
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
    <html lang="ru" suppressHydrationWarning>
      <head><script dangerouslySetInnerHTML={{ __html: `try{const t=localStorage.getItem('nodepath-theme')||'system';document.documentElement.dataset.theme=t==='system'?(matchMedia('(prefers-color-scheme: dark)').matches?'dark':'light'):t}catch{}` }} /></head>
      <body className="antialiased">{children}</body>
    </html>
  );
}
