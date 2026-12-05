import type { Metadata } from 'next';
import { Bricolage_Grotesque, Instrument_Sans, JetBrains_Mono } from 'next/font/google';
import './globals.css';
import Sidebar from '@/components/Sidebar';
import { getStats } from '@/lib/recall';

const head = Bricolage_Grotesque({ subsets: ['latin'], variable: '--font-head' });
const body = Instrument_Sans({ subsets: ['latin'], variable: '--font-body' });
const code = JetBrains_Mono({ subsets: ['latin'], variable: '--font-code' });

export const metadata: Metadata = { title: 'Recall', description: 'Browse what Claude Code remembers.' };
export const dynamic = 'force-dynamic';

const themeInit = `document.documentElement.dataset.theme=localStorage.theme||(matchMedia('(prefers-color-scheme: dark)').matches?'dark':'light')`;

export default function RootLayout({ children }: { children: React.ReactNode }) {
  const projects = getStats().projects;
  return (
    <html lang="en" suppressHydrationWarning className={`${head.variable} ${body.variable} ${code.variable}`}>
      <head><script dangerouslySetInnerHTML={{ __html: themeInit }} /></head>
      <body className="min-h-screen antialiased md:flex">
        <Sidebar projects={projects} />
        <main className="min-w-0 flex-1 px-5 py-8 md:px-10">
          <div className="mx-auto max-w-5xl">{children}</div>
        </main>
      </body>
    </html>
  );
}
