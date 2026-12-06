import type { Metadata } from 'next';
import { Plus_Jakarta_Sans } from 'next/font/google';
import './globals.css';
import { AuthProvider } from '@/components/providers/auth-provider';
import { RealtimeProvider } from '@/components/providers/realtime-provider';
import { ExperienceProvider } from '@/components/providers/experience-provider';
import { ThemeProvider } from '@/components/providers/theme-provider';
import { Navbar } from '@/components/layout/navbar';
import { Footer } from '@/components/layout/footer';
import { LiveNotificationToast } from '@/components/layout/live-notification-toast';
import { CompareDrawer } from '@/components/homestay/compare-drawer';
import { ScrollToTopButton } from '@/components/layout/scroll-to-top';

const jakarta = Plus_Jakarta_Sans({
  subsets: ['latin', 'vietnamese'],
  variable: '--font-jakarta',
  display: 'swap',
});

export const metadata: Metadata = {
  title: 'AnStay — Thuê & Quản Lý Homestay',
  description:
    'Chạm vào bình yên trên mọi hành trình nghỉ dưỡng. Tìm kiếm, đặt phòng và quản lý homestay thật dễ dàng.',
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="vi" className={jakarta.variable} suppressHydrationWarning>
      <head>
        <script
          dangerouslySetInnerHTML={{
            __html: `(function(){try{var t=localStorage.getItem('anstay_theme');if(t==='dark'||(!t&&window.matchMedia('(prefers-color-scheme: dark)').matches)){document.documentElement.classList.add('dark');}}catch(e){}})();`,
          }}
        />
      </head>
      <body className="min-h-screen flex flex-col bg-[#faf8f5] text-stone-900">
        <ThemeProvider>
          <AuthProvider>
            <RealtimeProvider>
              <ExperienceProvider>
                <Navbar />
                <main className="flex-1">{children}</main>
                <Footer />
                <CompareDrawer />
                <ScrollToTopButton />
                <LiveNotificationToast />
              </ExperienceProvider>
            </RealtimeProvider>
          </AuthProvider>
        </ThemeProvider>
      </body>
    </html>
  );
}
