// components/layout/Navbar.tsx
"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { Plus, User, LogOut, Menu, X, LayoutDashboard, ReceiptText, Calculator } from "lucide-react";
import { createClient } from "@/lib/supabase/client";
import { useState, useEffect } from "react";
import ConfirmDialog from "@/components/ui/ConfirmDialog";
import CalculatorModal from "@/components/ui/CalculatorModal";
import { useToast } from "@/components/ui/ToastProvider";
import { useTransactionModal } from "@/components/transactions/TransactionModalProvider";

const NAV_LINKS = [
  { href: "/", label: "Dashboard", icon: LayoutDashboard },
  { href: "/transactions", label: "Riwayat", icon: ReceiptText },
];

export default function Navbar() {
  const pathname = usePathname();
  const router = useRouter();
  const supabase = createClient();
  const { setGlobalLoading } = useToast();
  const { openTransactionModal } = useTransactionModal();
  const [showMenu, setShowMenu] = useState(false);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [calculatorOpen, setCalculatorOpen] = useState(false);
  const [showLogoutAlert, setShowLogoutAlert] = useState(false);
  const [logoutLoading, setLogoutLoading] = useState(false);

  // Close mobile menu on route change
  useEffect(() => {
    setMobileMenuOpen(false);
  }, [pathname]);

  // Lock body scroll when drawer is open
  useEffect(() => {
    document.body.style.overflow = mobileMenuOpen ? "hidden" : "";
    return () => {
      document.body.style.overflow = "";
    };
  }, [mobileMenuOpen]);

  const handleLogout = async () => {
    setLogoutLoading(true);
    setGlobalLoading(true);
    try {
      await supabase.auth.signOut();
      document.cookie = "dompetku_login_time=; path=/; max-age=0";
      setShowLogoutAlert(false);
      setMobileMenuOpen(false);
      router.push("/auth/login");
      router.refresh();
    } catch {
      setLogoutLoading(false);
      setGlobalLoading(false);
    }
  };

  const isActive = (href: string) =>
    href === "/" ? pathname === "/" : pathname === href;

  const isRecordPage = pathname === "/transactions/new";

  return (
    <>
      <header className="sticky top-0 z-40 w-full bg-canvas/90 backdrop-blur-md">
        <div className="max-w-[1280px] mx-auto px-4 sm:px-6 h-16 flex items-center justify-between gap-4">
          {/* Logo */}
          <Link href="/" className="flex items-center gap-2.5 flex-shrink-0">
            <div className="w-9 h-9 bg-ink rounded-full flex items-center justify-center">
              <span className="text-lime font-extrabold text-base font-display">D</span>
            </div>
            <span className="font-display font-extrabold text-ink text-lg tracking-tight">
              DompetKu
            </span>
          </Link>

          {/* Desktop nav pill */}
          <nav
            aria-label="Navigasi utama"
            className="hidden md:flex items-center gap-1 p-1 rounded-full bg-white border border-line"
          >
            {NAV_LINKS.map(({ href, label }) => (
              <Link
                key={href}
                href={href}
                aria-current={isActive(href) ? "page" : undefined}
                className={`px-5 h-9 inline-flex items-center rounded-full text-sm font-bold transition-colors ${
                  isActive(href)
                    ? "bg-ink text-white"
                    : "text-muted hover:text-ink"
                }`}
              >
                {label}
              </Link>
            ))}
          </nav>

          {/* Right actions */}
          <div className="flex items-center gap-2">
            {!isRecordPage && (
              <button
                type="button"
                onClick={() => openTransactionModal()}
                className="hidden md:inline-flex items-center gap-1.5 h-10 px-5 rounded-full bg-lime hover:bg-lime-hover text-ink text-sm font-bold transition-all active:scale-[0.97] cursor-pointer"
              >
                <Plus className="w-4 h-4 stroke-[2.5]" />
                Catat
              </button>
            )}

            {/* Quick Calculator Button (Desktop & Mobile) */}
            <button
              type="button"
              onClick={() => {
                setMobileMenuOpen(false);
                setCalculatorOpen(true);
              }}
              className="w-10 h-10 rounded-full bg-white border border-line flex items-center justify-center hover:border-line-strong text-ink transition-colors cursor-pointer"
              aria-label="Buka Kalkulator"
              title="Kalkulator"
            >
              <Calculator className="w-4 h-4" />
            </button>

            {/* Desktop Profile menu */}
            <div className="relative hidden md:block">
              <button
                type="button"
                onClick={() => setShowMenu(!showMenu)}
                className="w-10 h-10 rounded-full bg-white border border-line flex items-center justify-center hover:border-line-strong text-ink transition-colors cursor-pointer"
                aria-label="Menu Pengguna"
                aria-expanded={showMenu}
              >
                <User className="w-4 h-4" />
              </button>

              {showMenu && (
                <>
                  <div className="fixed inset-0 z-40" onClick={() => setShowMenu(false)} />
                  <div className="absolute right-0 top-12 w-56 bg-white border border-line rounded-3xl shadow-xl p-2 z-50 animate-in fade-in zoom-in-95 duration-150">
                    <div className="px-3 py-2.5">
                      <p className="text-sm font-bold text-ink">Akun DompetKu</p>
                      <p className="text-xs text-muted">Kelola data keuangan Anda</p>
                    </div>
                    <button
                      type="button"
                      onClick={() => {
                        setShowMenu(false);
                        setShowLogoutAlert(true);
                      }}
                      className="w-full px-3 py-2.5 rounded-2xl text-sm font-bold text-left text-loss hover:bg-loss-soft flex items-center gap-2 transition-colors cursor-pointer"
                    >
                      <LogOut className="w-4 h-4" />
                      Keluar Akun
                    </button>
                  </div>
                </>
              )}
            </div>

            {/* Mobile hamburger */}
            <button
              type="button"
              onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
              className="md:hidden w-10 h-10 rounded-full bg-white border border-line flex items-center justify-center text-ink cursor-pointer"
              aria-label={mobileMenuOpen ? "Tutup menu" : "Buka menu navigasi"}
              aria-expanded={mobileMenuOpen}
            >
              {mobileMenuOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
            </button>
          </div>
        </div>
      </header>

      {/* Mobile drawer */}
      {mobileMenuOpen && (
        <div className="md:hidden fixed inset-x-0 top-16 bottom-0 z-30 bg-canvas animate-in fade-in duration-150">
          <div className="px-4 pt-2 pb-8 flex flex-col h-full">
            <button
              type="button"
              onClick={() => {
                setMobileMenuOpen(false);
                openTransactionModal();
              }}
              className="flex items-center justify-center gap-2 h-14 rounded-full bg-lime text-ink text-base font-bold active:scale-[0.98] transition-transform cursor-pointer"
            >
              <Plus className="w-5 h-5 stroke-[2.5]" />
              Catat Transaksi
            </button>

            <nav aria-label="Navigasi mobile" className="mt-5 space-y-1.5">
              {NAV_LINKS.map(({ href, label, icon: Icon }) => (
                <Link
                  key={href}
                  href={href}
                  aria-current={isActive(href) ? "page" : undefined}
                  className={`flex items-center gap-3 h-14 px-5 rounded-full text-base font-bold transition-colors ${
                    isActive(href)
                      ? "bg-ink text-white"
                      : "bg-white text-ink border border-line"
                  }`}
                >
                  <Icon className="w-5 h-5" />
                  {label}
                </Link>
              ))}
              <button
                type="button"
                onClick={() => {
                  setMobileMenuOpen(false);
                  setCalculatorOpen(true);
                }}
                className="w-full flex items-center gap-3 h-14 px-5 rounded-full text-base font-bold bg-white text-ink border border-line transition-colors cursor-pointer"
              >
                <Calculator className="w-5 h-5" />
                Kalkulator
              </button>
            </nav>

            <div className="mt-auto">
              <button
                type="button"
                onClick={() => {
                  setMobileMenuOpen(false);
                  setShowLogoutAlert(true);
                }}
                className="w-full h-12 rounded-full text-sm font-bold text-loss bg-loss-soft flex items-center justify-center gap-2 cursor-pointer"
              >
                <LogOut className="w-4 h-4" />
                Keluar Akun
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Standalone Calculator Modal */}
      <CalculatorModal
        isOpen={calculatorOpen}
        onClose={() => setCalculatorOpen(false)}
      />

      {/* Crucial alert: logout confirmation */}
      <ConfirmDialog
        isOpen={showLogoutAlert}
        title="Konfirmasi Keluar Akun"
        description="Apakah Anda yakin ingin keluar dari akun DompetKu? Anda perlu memasukkan email dan kata sandi kembali untuk mengakses catatan keuangan Anda."
        confirmText="Ya, Keluar Akun"
        cancelText="Tetap di Sini"
        variant="warning"
        iconType="logout"
        loading={logoutLoading}
        onConfirm={handleLogout}
        onClose={() => setShowLogoutAlert(false)}
      />
    </>
  );
}
