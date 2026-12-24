import type { Metadata } from "next";
import Script from "next/script";
import { Geist, Geist_Mono } from "next/font/google";
import "./globals.css";
import Sidebar from "@/components/sidebar";
import { getCurrentUser } from "@/lib/auth";
import ToastProvider from "@/components/ui/toast";
import ThemeProvider from "@/components/theme-provider";
import { getLocale } from "@/i18n/server";

const geistSans = Geist({
  variable: "--font-geist-sans",
  subsets: ["latin"],
});

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
});

export const metadata: Metadata = {
  title: "Gupta Hardware",
  description: "Gupta Hardware Management System",
};

export default async function RootLayout({ children }: LayoutProps<"/">) {
    const user = await getCurrentUser();
  const locale = user?.language && ["en", "hi"].includes(user.language) ? user.language : await getLocale();

  return (
    <html
      lang={locale}
      className={`${geistSans.variable} ${geistMono.variable} h-full antialiased`}
      suppressHydrationWarning
    >
      <head>
        <Script
          id="theme-init"
          strategy="beforeInteractive"
          dangerouslySetInnerHTML={{
            __html: `(function(){try{var t=localStorage.getItem('theme');var d=t==='dark'||(t!=='light'&&window.matchMedia('(prefers-color-scheme: dark)').matches);var c=document.documentElement.classList;c.toggle('dark',d);c.toggle('light',!d);}catch(e){}})();`,
          }}
        />
      </head>
      <body className="min-h-full bg-background text-foreground">
        <div className="flex min-h-screen flex-col md:flex-row">
          <ThemeProvider>
            {user && (
              <Sidebar role={user.role} userName={user.name} userEmail={user.email} locale={locale} />
            )}
            <ToastProvider>
              <main className="flex-1 p-4 pt-20 md:p-6 md:pt-6">{children}</main>
            </ToastProvider>
          </ThemeProvider>
        </div>
      </body>
    </html>
  );
}