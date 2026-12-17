// app/auth/layout.tsx
import type { Metadata } from "next";
import Link from "next/link";

export const metadata: Metadata = {
  title: "Masuk & Daftar",
};

export default function AuthLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className="min-h-screen bg-canvas flex flex-col justify-between">
      <header className="max-w-[1160px] w-full mx-auto px-5 sm:px-8 h-16 flex items-center justify-between">
        <Link href="/" className="flex items-center gap-2.5">
          <div className="w-9 h-9 bg-ink rounded-full flex items-center justify-center">
            <span className="text-lime font-extrabold text-base font-display">D</span>
          </div>
          <span className="font-display font-extrabold text-ink text-lg tracking-tight">
            DompetKu
          </span>
        </Link>
        <span className="text-xs font-bold text-muted hidden sm:inline">
          Catat keuangan tanpa ribet
        </span>
      </header>

      <main className="flex-1 flex items-center justify-center px-4 py-6 sm:py-10">
        {children}
      </main>

      <footer className="max-w-[1160px] w-full mx-auto px-5 sm:px-8 py-5 flex items-center justify-between text-xs text-subtle">
        <span>DompetKu © 2026</span>
        <span>Sesi aman otomatis 6 jam</span>
      </footer>
    </div>
  );
}
