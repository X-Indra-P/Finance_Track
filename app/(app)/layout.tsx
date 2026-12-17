// app/(app)/layout.tsx
// Protected layout — Navbar + footer for all main app pages
import Navbar from "@/components/layout/Navbar";
import SessionTimeoutWatcher from "@/components/auth/SessionTimeoutWatcher";
import TransactionModalProvider from "@/components/transactions/TransactionModalProvider";

export default function AppLayout({ children }: { children: React.ReactNode }) {
  return (
    <TransactionModalProvider>
      <div className="min-h-screen flex flex-col bg-canvas">
        {/* 6-hour session timeout watcher */}
        <SessionTimeoutWatcher />
        <Navbar />
        <main className="flex-1 max-w-[1280px] w-full mx-auto px-4 sm:px-6 pt-2 sm:pt-4 pb-12">
          {children}
        </main>
        <footer className="py-6 px-6 hidden sm:block">
          <div className="max-w-[1280px] mx-auto flex items-center justify-between text-xs text-subtle">
            <span>DompetKu © 2026 · Catat keuangan dengan bijak.</span>
            <span>Data kamu aman &amp; terenkripsi</span>
          </div>
        </footer>
      </div>
    </TransactionModalProvider>
  );
}
