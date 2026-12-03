import type { Metadata } from 'next';
import { Plus_Jakarta_Sans, DM_Sans, JetBrains_Mono } from 'next/font/google';
import './globals.css';

const plusJakarta = Plus_Jakarta_Sans({
  subsets: ['latin'],
  weight: ['500', '600', '700'],
  variable: '--font-jakarta',
  display: 'swap',
});

const dmSans = DM_Sans({
  subsets: ['latin'],
  weight: ['400', '500', '600', '700'],
  variable: '--font-dm-sans',
  display: 'swap',
});

const jetbrainsMono = JetBrains_Mono({
  subsets: ['latin'],
  weight: ['400', '500', '600'],
  variable: '--font-jetbrains',
  display: 'swap',
});

export const metadata: Metadata = {
  title: 'Plant Scientist — Botanical Diagnostics & Crop Agronomy',
  description:
    'Editorial botanical web platform for plant pathology diagnosis, crop lifecycle tracking, multimodal AI agronomy assistance, and multilingual voice guidance.',
  icons: {
    icon: '/icon.svg',
    apple: '/logo.png',
  },
  openGraph: {
    title: 'Plant Scientist — Botanical Diagnostics & Crop Agronomy',
    description:
      'Editorial botanical web platform for plant pathology diagnosis, crop lifecycle tracking, multimodal AI agronomy assistance, and multilingual voice guidance.',
    type: 'website',
    images: [{ url: '/logo.png', width: 512, height: 512, alt: 'Plant Scientist logo' }],
  },
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html
      lang="en"
      className={`${plusJakarta.variable} ${dmSans.variable} ${jetbrainsMono.variable}`}
    >
      <body className="min-h-screen bg-[#f5f4ee] text-[#182b2a] antialiased selection:bg-[#2d7a56]/15 selection:text-[#182b2a]">
        {children}
      </body>
    </html>
  );
}
