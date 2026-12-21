import { Geist, Geist_Mono } from "next/font/google";
import "./globals.css";

const sans = Geist({
  variable: "--font-geist-sans",
  subsets: ["latin"],
  display: "swap",
});

const mono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
  display: "swap",
});

export const metadata = {
  title: {
    default: "QTM Substrate Console",
    template: "%s | QTM",
  },
  description:
    "Create and explore QuantPerm substrates, inspect state, and follow transitions and events.",
  applicationName: "QTM",
};

function QTMMark() {
  return (
    <svg
      viewBox="0 0 36 36"
      fill="none"
      className="h-9 w-9 shrink-0"
      aria-hidden="true"
    >
      <rect
        x="1"
        y="1"
        width="34"
        height="34"
        rx="9"
        stroke="currentColor"
        strokeOpacity=".2"
      />
      <path
        d="M18 5.5 29 12v12l-11 6.5L7 24V12L18 5.5Z"
        stroke="currentColor"
        strokeWidth="1.4"
      />
      <path
        d="M18 5.5V18M7 12l11 6 11-6M18 18v12.5"
        stroke="currentColor"
        strokeWidth="1.2"
        strokeOpacity=".65"
      />
      <circle cx="18" cy="18" r="2.5" fill="currentColor" />
    </svg>
  );
}

export default function RootLayout({ children }) {
  return (
    <html
      lang="en"
      className={`${sans.variable} ${mono.variable} min-h-full overflow-x-hidden antialiased`}
    >
      <body className="min-h-screen w-full overflow-x-hidden bg-[#f7f8f7] font-sans text-zinc-950 selection:bg-emerald-100 selection:text-emerald-950 dark:bg-[#0b0d0c] dark:text-zinc-100 dark:selection:bg-emerald-900 dark:selection:text-white">
        <a
          href="#main-content"
          className="sr-only focus:not-sr-only focus:fixed focus:left-4 focus:top-4 focus:z-50 focus:rounded-xl focus:bg-white focus:px-4 focus:py-3 focus:text-sm focus:font-semibold focus:shadow-lg dark:focus:bg-zinc-900"
        >
          Skip to content
        </a>

        <div
          aria-hidden="true"
          className="pointer-events-none fixed inset-x-0 top-0 -z-10 h-80 bg-[radial-gradient(ellipse_at_top,_rgba(16,185,129,0.09),_transparent_68%)]"
        />

        <div className="flex min-h-screen w-full min-w-0 flex-col">
          <header className="sticky top-0 z-40 w-full border-b border-zinc-200/80 bg-white/85 backdrop-blur-xl dark:border-zinc-800/80 dark:bg-[#101311]/85">
            <div className="mx-auto flex min-h-[4.25rem] w-full max-w-[1920px] items-center justify-between gap-4 px-3 sm:px-6 lg:px-8">
              <a
                href="/"
                aria-label="QTM home"
                className="group flex min-w-0 items-center gap-3"
              >
                <span className="text-emerald-700 transition group-hover:text-emerald-600 dark:text-emerald-400">
                  <QTMMark />
                </span>
                <span className="min-w-0">
                  <span className="block text-sm font-bold tracking-tight">
                    QTM
                  </span>
                  <span className="mt-0.5 block truncate text-[10px] font-medium tracking-wide text-zinc-500 dark:text-zinc-400">
                    SUBSTRATE WORKSPACE
                  </span>
                </span>
              </a>

              <div className="flex shrink-0 items-center gap-2">
                <span className="hidden text-[11px] text-zinc-500 sm:inline dark:text-zinc-400">
                  QuantPerm runtime
                </span>
                <span className="h-1.5 w-1.5 rounded-full bg-emerald-500 shadow-[0_0_10px_rgba(16,185,129,0.55)]" />
                <span className="text-[10px] font-semibold uppercase tracking-wider text-zinc-500 dark:text-zinc-400">
                  QTM
                </span>
              </div>
            </div>
          </header>

          <main
            id="main-content"
            className="mx-auto flex w-full max-w-[1920px] min-w-0 flex-1 px-2.5 py-3 sm:px-5 sm:py-6 lg:px-8 lg:py-8"
          >
            <div className="w-full min-w-0">
              {children}
            </div>
          </main>

          <footer className="mt-auto border-t border-zinc-200/80 bg-white/60 dark:border-zinc-800/80 dark:bg-[#101311]/60">
            <div className="mx-auto flex w-full max-w-[1920px] flex-wrap items-center justify-between gap-2 px-3 py-3 text-[10px] text-zinc-500 sm:px-6 lg:px-8 dark:text-zinc-400">
              <span>QTM Substrate Workspace</span>
              <nav aria-label="Workspace navigation" className="flex flex-wrap items-center gap-3">
                <a className="transition hover:text-emerald-700 dark:hover:text-emerald-400" href="/">
                  Substrate
                </a>
                <a className="transition hover:text-emerald-700 dark:hover:text-emerald-400" href="/network">
                  Network
                </a>
              </nav>
            </div>
          </footer>
        </div>
      </body>
    </html>
  );
}
