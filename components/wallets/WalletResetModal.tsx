// components/wallets/WalletResetModal.tsx
"use client";

import { useState, useEffect } from "react";
import { useRouter } from "next/navigation";
import { X, RotateCcw, AlertCircle, Check } from "lucide-react";
import { createClient } from "@/lib/supabase/client";
import type { Wallet as WalletType } from "@/types/database";
import ProgressBar from "@/components/ui/ProgressBar";
import ConfirmDialog from "@/components/ui/ConfirmDialog";
import { useToast } from "@/components/ui/ToastProvider";
import { formatRupiah } from "@/lib/utils/currency";
import { resetWalletBalance } from "@/lib/supabase/wallet-ops";

interface Props {
  isOpen: boolean;
  onClose: () => void;
  wallets: WalletType[];
  defaultWalletId?: string;
  userId?: string;
  onSuccess?: () => void;
}

export default function WalletResetModal({
  isOpen,
  onClose,
  wallets,
  defaultWalletId,
  userId,
  onSuccess,
}: Props) {
  const router = useRouter();
  const supabase = createClient();
  const { showSuccess, showError, setGlobalLoading } = useToast();

  const [selectedWalletId, setSelectedWalletId] = useState("");
  const [note, setNote] = useState("");
  const [loading, setLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState("");
  const [showConfirmAlert, setShowConfirmAlert] = useState(false);

  useEffect(() => {
    if (isOpen) {
      const nonZeroWallet = wallets.find((w) => (w.balance || 0) !== 0);
      setSelectedWalletId(defaultWalletId || nonZeroWallet?.id || wallets[0]?.id || "");
      setNote("");
      setErrorMsg("");
      setShowConfirmAlert(false);
    }
  }, [isOpen, defaultWalletId, wallets]);

  useEffect(() => {
    if (!isOpen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape" && !loading && !showConfirmAlert) onClose();
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [isOpen, loading, showConfirmAlert, onClose]);

  if (!isOpen) return null;

  const selectedWallet = wallets.find((w) => w.id === selectedWalletId) || null;
  const currentBalance = selectedWallet?.balance || 0;

  const handleFormSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedWallet) {
      setErrorMsg("Pilih dompet yang ingin direset.");
      return;
    }
    if (currentBalance === 0) {
      setErrorMsg(`Saldo ${selectedWallet.name} sudah Rp 0.`);
      return;
    }
    setErrorMsg("");
    setShowConfirmAlert(true);
  };

  const executeReset = async () => {
    if (!selectedWallet) return;
    setLoading(true);
    setGlobalLoading(true);
    setErrorMsg("");

    try {
      let uid = userId;
      if (!uid) {
        const {
          data: { user },
        } = await supabase.auth.getUser();
        if (!user) throw new Error("Sesi login berakhir. Silakan login kembali.");
        uid = user.id;
      }

      await resetWalletBalance(supabase, {
        walletId: selectedWallet.id,
        currentBalance,
        note: note.trim() || undefined,
        userId: uid,
        walletName: selectedWallet.name,
      });

      setLoading(false);
      setGlobalLoading(false);
      setShowConfirmAlert(false);

      showSuccess(
        "Saldo Berhasil Direset!",
        `Saldo ${selectedWallet.name} kini telah dikembalikan menjadi Rp 0.`
      );

      if (onSuccess) onSuccess();
      router.refresh();
      onClose();
    } catch (err: unknown) {
      setLoading(false);
      setGlobalLoading(false);
      setShowConfirmAlert(false);
      const msg = err instanceof Error ? err.message : "Terjadi kesalahan saat mereset saldo.";
      setErrorMsg(msg);
      showError("Gagal Mereset Saldo", msg);
    }
  };

  return (
    <>
      <div
        className="fixed inset-0 z-50 flex items-end sm:items-center justify-center p-0 sm:p-4 bg-black/60 backdrop-blur-xs animate-in fade-in duration-150"
        onClick={loading ? undefined : onClose}
        role="dialog"
        aria-modal="true"
        aria-label="Reset saldo dompet"
      >
        <div
          className="w-full sm:w-[480px] sm:max-w-[94vw] bg-canvas rounded-t-[2rem] sm:rounded-[2rem] border border-line shadow-2xl max-h-[92vh] sm:max-h-[88vh] flex flex-col overflow-hidden animate-in slide-in-from-bottom-4 duration-200"
          onClick={(e) => e.stopPropagation()}
        >
          <div className="sm:hidden flex justify-center pt-2.5 pb-1 flex-shrink-0 bg-white">
            <div className="w-10 h-1 rounded-full bg-line-strong" />
          </div>

          <ProgressBar loading={loading} height="h-1" />

          {/* Header */}
          <div className="flex items-center justify-between px-5 py-3.5 sm:px-6 sm:py-4 bg-white border-b border-line flex-shrink-0">
            <div>
              <h3 className="text-lg sm:text-xl font-extrabold text-ink font-display tracking-tight">
                Reset saldo
              </h3>
              <p className="text-xs text-muted">
                Kembalikan saldo dompet ke Rp 0 tanpa menambah pengeluaran.
              </p>
            </div>
            {!loading && (
              <button
                type="button"
                onClick={onClose}
                className="w-9 h-9 rounded-full bg-neutral-soft hover:bg-line flex items-center justify-center text-ink transition-colors cursor-pointer"
                aria-label="Tutup"
              >
                <X className="w-4 h-4" />
              </button>
            )}
          </div>

          {/* Body */}
          <form
            id="wallet-reset-form"
            onSubmit={handleFormSubmit}
            className="flex-1 overflow-y-auto p-5 sm:p-6 space-y-5"
          >
            {errorMsg && (
              <div className="p-3.5 rounded-2xl bg-loss-soft text-loss text-xs font-bold flex items-start gap-2">
                <AlertCircle className="w-4 h-4 flex-shrink-0 mt-0.5" />
                <span>{errorMsg}</span>
              </div>
            )}

            <div className="space-y-2">
              <label className="text-xs font-bold text-muted uppercase tracking-wider block px-1">
                Pilih dompet
              </label>
              <div className="space-y-2 max-h-56 overflow-y-auto pr-1">
                {wallets.map((w) => {
                  const isSelected = selectedWalletId === w.id;
                  const isZero = (w.balance || 0) === 0;
                  return (
                    <button
                      key={w.id}
                      type="button"
                      onClick={() => {
                        setSelectedWalletId(w.id);
                        setErrorMsg("");
                      }}
                      className={`w-full p-3.5 rounded-2xl border text-left transition-all flex items-center justify-between gap-3 cursor-pointer ${
                        isSelected
                          ? "border-ink bg-ink text-white"
                          : "border-line bg-white text-ink hover:border-line-strong"
                      }`}
                    >
                      <div className="flex items-center gap-3 min-w-0">
                        <span
                          className="w-8 h-8 rounded-full flex items-center justify-center text-white text-xs font-bold flex-shrink-0"
                          style={{ backgroundColor: w.color || "#111413" }}
                        >
                          {w.name[0]?.toUpperCase()}
                        </span>
                        <div className="min-w-0">
                          <p className="text-sm font-bold truncate">{w.name}</p>
                          <p
                            className={`text-xs tabular-nums ${
                              isSelected
                                ? "text-white/70"
                                : isZero
                                ? "text-subtle"
                                : "text-muted"
                            }`}
                          >
                            Saldo: {formatRupiah(w.balance || 0)}
                          </p>
                        </div>
                      </div>

                      {isSelected && (
                        <span className="w-6 h-6 rounded-full bg-lime text-ink flex items-center justify-center flex-shrink-0">
                          <Check className="w-3.5 h-3.5 stroke-[3]" />
                        </span>
                      )}
                    </button>
                  );
                })}
              </div>
            </div>

            {selectedWallet && (
              <div className="rounded-3xl bg-white border border-line p-4 flex items-center justify-between text-xs">
                <div>
                  <span className="text-muted block">Saldo saat ini</span>
                  <span className="font-extrabold text-ink tabular-nums text-base font-display">
                    {formatRupiah(currentBalance)}
                  </span>
                </div>
                <span className="text-subtle font-bold text-base">→</span>
                <div className="text-right">
                  <span className="text-muted block">Setelah reset</span>
                  <span className="font-extrabold text-loss tabular-nums text-base font-display">
                    Rp 0
                  </span>
                </div>
              </div>
            )}

            <div className="rounded-3xl bg-white border border-line p-4 sm:p-5">
              <label className="text-xs font-bold text-muted uppercase tracking-wider block mb-1.5">
                Catatan (Opsional)
              </label>
              <input
                type="text"
                value={note}
                onChange={(e) => setNote(e.target.value)}
                placeholder="Contoh: Tutup buku bulan ini, mulai saldo baru..."
                className="w-full h-11 px-4 rounded-2xl border border-line bg-canvas focus:bg-white text-sm text-ink placeholder:text-subtle focus:border-ink focus:outline-none"
              />
            </div>
          </form>

          {/* Footer */}
          <div className="px-5 py-3.5 sm:px-6 sm:py-4 bg-white border-t border-line flex items-center gap-2.5 flex-shrink-0 pb-[max(0.9rem,env(safe-area-inset-bottom))]">
            <button
              type="button"
              onClick={onClose}
              disabled={loading}
              className="h-12 px-5 rounded-full border border-line-strong bg-white hover:bg-neutral-soft text-ink text-sm font-bold transition-colors cursor-pointer"
            >
              Batal
            </button>
            <button
              type="submit"
              form="wallet-reset-form"
              disabled={loading || !selectedWallet || currentBalance === 0}
              className="flex-1 h-12 rounded-full bg-loss hover:opacity-90 disabled:opacity-45 text-white text-sm font-extrabold transition-all active:scale-[0.98] cursor-pointer flex items-center justify-center gap-2"
            >
              <RotateCcw className="w-4 h-4" />
              Reset ke Rp 0
            </button>
          </div>
        </div>
      </div>

      <ConfirmDialog
        isOpen={showConfirmAlert}
        title={`Reset Saldo ${selectedWallet?.name || "Dompet"}?`}
        description={`Saldo dompet "${selectedWallet?.name}" sebesar ${formatRupiah(
          currentBalance
        )} akan dikembalikan menjadi Rp 0. Tindakan ini tidak akan menambah pengeluaran bulanan.`}
        confirmText="Ya, Reset ke Rp 0"
        cancelText="Batal"
        variant="destructive"
        loading={loading}
        onConfirm={executeReset}
        onClose={() => setShowConfirmAlert(false)}
      />
    </>
  );
}
