import type { Metadata, Viewport } from 'next';
import type { ReactNode } from 'react';
import { ToastProvider } from '@/components/ui/Toast';
import { signFont, slabFont } from './fonts';
import './globals.css';

export const metadata: Metadata = {
  metadataBase: new URL('https://vivagrid.vercel.app'),
  description:
    'Makes a project viva timetable from everyone’s free times. If an examiner drops out, it moves as few vivas as it can.',
  title: 'VivaGrid',
  other: {
    'darkreader-lock': 'true',
  },
};

export const viewport: Viewport = {
  colorScheme: 'only light',
};

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html
      lang="en-IN"
      className={`${signFont.variable} ${slabFont.variable}`}
    >
      <body>
        <ToastProvider>{children}</ToastProvider>
      </body>
    </html>
  );
}
