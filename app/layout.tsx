import type { Metadata } from "next";
import "./globals.css";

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
