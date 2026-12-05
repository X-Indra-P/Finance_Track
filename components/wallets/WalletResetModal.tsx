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
        className="fixed inset-0 z-50 flex items-end sm:items-center justify-center p-0 sm:p-4 bg-black/60 backdrop-blur-xs animate-in fade-in duration-200"
        onClick={loading ? undefined : onClose}
      >
        <div
          className="w-full sm:w-[480px] sm:max-w-[92vw] bg-white rounded-t-3xl sm:rounded-2xl border border-slate-200 shadow-2xl max-h-[92vh] sm:max-h-[88vh] flex flex-col overflow-hidden animate-in slide-in-from-bottom-4 duration-200"
          onClick={(e) => e.stopPropagation()}
        >
          {/* Mobile drag handle */}
          <div className="sm:hidden flex justify-center pt-2.5 pb-1 flex-shrink-0 bg-white">
            <div className="w-10 h-1 rounded-full bg-slate-300" />
          </div>

          <ProgressBar loading={loading} height="h-1" />

          {/* Header */}
          <div className="flex items-center justify-between px-5 py-3.5 sm:px-6 sm:py-4 border-b border-slate-100 flex-shrink-0 bg-white">
            <div className="flex items-center gap-2.5">
              <div className="w-9 h-9 rounded-xl bg-rose-50 border border-rose-200 flex items-center justify-center text-rose-600">
                <RotateCcw className="w-4 h-4" />
              </div>
              <div>
                <h3 className="text-base sm:text-lg font-bold text-slate-900 font-display">
                  Reset Saldo Dompet
                </h3>
                <p className="text-xs text-slate-500">
                  Kembalikan saldo dompet terpilih menjadi Rp 0 secara instan.
                </p>
              </div>
            </div>
            {!loading && (
              <button
                type="button"
                onClick={onClose}
                className="text-slate-400 hover:text-slate-600 p-1.5 rounded-xl hover:bg-slate-100 transition-colors cursor-pointer"
                aria-label="Tutup"
              >
                <X className="w-4 h-4" />
              </button>
            )}
          </div>

          {/* Form Body */}
          <form onSubmit={handleFormSubmit} className="p-5 sm:p-6 space-y-4 overflow-y-auto">
            {errorMsg && (
              <div className="p-3 rounded-xl bg-rose-50 border border-rose-200 text-rose-800 text-xs flex items-start gap-2">
                <AlertCircle className="w-4 h-4 text-rose-600 flex-shrink-0 mt-0.5" />
                <span>{errorMsg}</span>
              </div>
            )}

            {/* Wallet Picker */}
            <div>
              <label className="text-xs font-bold text-slate-500 uppercase tracking-wider block mb-2">
                Pilih Dompet yang Akan Direset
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
                      className={`w-full p-3 rounded-xl border text-left transition-all flex items-center justify-between gap-3 cursor-pointer ${
                        isSelected
                          ? "border-rose-500 bg-rose-50/50 ring-2 ring-rose-500/15"
                          : "border-slate-200 hover:border-slate-300 bg-white"
                      }`}
                    >
                      <div className="flex items-center gap-2.5 min-w-0">
                        <span
                          className="w-7 h-7 rounded-lg flex items-center justify-center text-white text-xs font-bold flex-shrink-0"
                          style={{ backgroundColor: w.color || "#047857" }}
                        >
                          {w.name[0]?.toUpperCase()}
                        </span>
                        <div className="min-w-0">
                          <p className="text-xs sm:text-sm font-bold text-slate-900 truncate">
                            {w.name}
                          </p>
                          <p className="text-[11px] text-slate-500 tabular-nums">
                            Saldo saat ini:{" "}
                            <strong className={isZero ? "text-slate-400" : "text-slate-800"}>
                              {formatRupiah(w.balance || 0)}
                            </strong>
                          </p>
                        </div>
                      </div>

                      {isSelected && (
                        <span className="w-5 h-5 rounded-full bg-rose-600 text-white flex items-center justify-center flex-shrink-0">
                          <Check className="w-3 h-3" />
                        </span>
                      )}
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Preview Reset */}
            {selectedWallet && (
              <div className="p-3.5 rounded-xl bg-slate-50 border border-slate-200/80 flex items-center justify-between text-xs">
                <div>
                  <span className="text-slate-500 block">Saldo Sebelum</span>
                  <span className="font-bold text-slate-800 tabular-nums text-sm">
                    {formatRupiah(currentBalance)}
                  </span>
                </div>
                <span className="text-slate-400 font-bold">→</span>
                <div className="text-right">
                  <span className="text-slate-500 block">Saldo Setelah Reset</span>
                  <span className="font-extrabold text-rose-700 tabular-nums text-sm">
                    Rp 0
                  </span>
                </div>
              </div>
            )}

            {/* Optional Note */}
            <div>
              <label className="text-xs font-bold text-slate-500 uppercase tracking-wider block mb-1.5">
                Catatan (Opsional)
              </label>
              <input
                type="text"
                value={note}
                onChange={(e) => setNote(e.target.value)}
                placeholder="Contoh: Tutup buku bulan ini, Mulai saldo baru, dll."
                className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 bg-white text-xs sm:text-sm text-slate-800 placeholder:text-slate-400 focus:border-rose-500 focus:outline-none focus:ring-2 focus:ring-rose-500/15"
              />
            </div>

            {/* Footer Buttons */}
            <div className="flex items-center gap-2.5 pt-2">
              <button
                type="button"
                onClick={onClose}
                disabled={loading}
                className="flex-1 py-2.5 rounded-xl border border-slate-200 bg-white hover:bg-slate-50 text-slate-700 text-xs sm:text-sm font-semibold transition-colors cursor-pointer"
              >
                Batal
              </button>
              <button
                type="submit"
                disabled={loading || !selectedWallet || currentBalance === 0}
                className="flex-1 py-2.5 rounded-xl bg-rose-600 hover:bg-rose-700 disabled:opacity-50 disabled:cursor-not-allowed text-white text-xs sm:text-sm font-bold shadow-xs transition-all cursor-pointer flex items-center justify-center gap-1.5"
              >
                <RotateCcw className="w-3.5 h-3.5" />
                Reset ke Rp 0
              </button>
            </div>
          </form>
        </div>
      </div>

      {/* Crucial Alert Confirmation */}
      <ConfirmDialog
        isOpen={showConfirmAlert}
        title={`Reset Saldo ${selectedWallet?.name || "Dompet"}?`}
        description={`Saldo dompet "${selectedWallet?.name}" sebesar ${formatRupiah(
          currentBalance
        )} akan dikembalikan menjadi Rp 0. Tindakan ini akan dicatat sebagai Penyesuaian Saldo di riwayat transaksi.`}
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

