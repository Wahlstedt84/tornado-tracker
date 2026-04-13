import type { Metadata } from 'next';
import './globals.css';

export const metadata: Metadata = {
  title: 'Tornado Tracker — Live Storm Alerts',
  description: 'Real-time tornado warnings, watches, and confirmed reports from NOAA & SPC',
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="en">
      <body className="bg-background text-white antialiased">{children}</body>
    </html>
  );
}
