// components/wallets/WalletAdjustmentModal.tsx
"use client";

import { useState, useEffect } from "react";
import { useRouter } from "next/navigation";
import { X, AlertCircle } from "lucide-react";
import { createClient } from "@/lib/supabase/client";
import type { Wallet as WalletType } from "@/types/database";
import ProgressBar from "@/components/ui/ProgressBar";
import ConfirmDialog from "@/components/ui/ConfirmDialog";
import { useToast } from "@/components/ui/ToastProvider";
import { formatRupiah } from "@/lib/utils/currency";
import { executeWalletAdjustment } from "@/lib/supabase/wallet-ops";

interface Props {
  isOpen: boolean;
  onClose: () => void;
  wallet: WalletType | null;
  userId?: string;
  onSuccess?: () => void;
}

export default function WalletAdjustmentModal({
  isOpen,
  onClose,
  wallet,
  userId,
  onSuccess,
}: Props) {
  const router = useRouter();
  const supabase = createClient();
  const { showSuccess, showError, setGlobalLoading } = useToast();

  const [rawActualBalance, setRawActualBalance] = useState("");
  const [note, setNote] = useState("");
  const [loading, setLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState("");
  const [showConfirmAlert, setShowConfirmAlert] = useState(false);

  useEffect(() => {
    if (wallet && isOpen) {
      setRawActualBalance(Math.round(wallet.balance || 0).toString());
      setNote("");
      setErrorMsg("");
    }
  }, [wallet, isOpen]);

  useEffect(() => {
    if (!isOpen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape" && !loading && !showConfirmAlert) onClose();
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [isOpen, loading, showConfirmAlert, onClose]);

  if (!isOpen || !wallet) return null;

  const currentBalance = wallet.balance || 0;
  const actualBalance = rawActualBalance !== "" ? parseInt(rawActualBalance, 10) : 0;
  const difference = actualBalance - currentBalance;

  const handleFormSubmit = (e: React.FormEvent) => {
    e.preventDefault();

    if (rawActualBalance === "") {
      setErrorMsg("Masukkan saldo aktual saat ini.");
      return;
    }
    if (difference === 0) {
      setErrorMsg("Saldo aktual sama persis dengan saldo tercatat (tidak ada selisih).");
      return;
    }
    if (Math.abs(difference) >= 5_000_000) {
      setShowConfirmAlert(true);
      return;
    }

    executeAdjustment();
  };

  const executeAdjustment = async () => {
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

      await executeWalletAdjustment(supabase, {
        walletId: wallet.id,
        currentBalance,
        actualBalance,
        note: note.trim() || undefined,
        userId: uid,
        walletName: wallet.name,
      });

      setLoading(false);
      setGlobalLoading(false);
      setShowConfirmAlert(false);

      showSuccess(
        "Saldo Berhasil Dikoreksi!",
        `Saldo ${wallet.name} disesuaikan menjadi ${formatRupiah(actualBalance)}.`
      );

      if (onSuccess) onSuccess();
      router.refresh();
      onClose();
    } catch (err: unknown) {
      setLoading(false);
      setGlobalLoading(false);
      const msg = err instanceof Error ? err.message : "Terjadi kesalahan.";
      setErrorMsg(msg);
      showError("Gagal Mengoreksi Saldo", msg);
    }
  };

  return (
    <>
      <div
        className="fixed inset-0 z-50 flex items-end sm:items-center justify-center p-0 sm:p-4 bg-black/60 backdrop-blur-xs animate-in fade-in duration-150"
        onClick={loading ? undefined : onClose}
        role="dialog"
        aria-modal="true"
        aria-label="Koreksi saldo dompet"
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
                Koreksi saldo
              </h3>
              <p className="text-xs text-muted">
                Sesuaikan saldo {wallet.name} (tidak dihitung pemasukan/pengeluaran).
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
            id="wallet-adjustment-form"
            onSubmit={handleFormSubmit}
            className="flex-1 overflow-y-auto p-5 sm:p-6 space-y-5"
          >
            {errorMsg && (
              <div className="p-3.5 rounded-2xl bg-loss-soft text-loss text-xs font-bold flex items-start gap-2">
                <AlertCircle className="w-4 h-4 flex-shrink-0 mt-0.5" />
                <span>{errorMsg}</span>
              </div>
            )}

            {/* Current vs Actual */}
            <div className="rounded-3xl bg-white border border-line p-5 space-y-4">
              <div className="flex items-center justify-between text-xs">
                <span className="font-bold text-muted uppercase tracking-wider">
                  Saldo tercatat di aplikasi
                </span>
                <strong className="text-sm text-ink font-display tabular-nums">
                  {formatRupiah(currentBalance)}
                </strong>
              </div>

              <div>
                <label className="text-xs font-bold text-muted uppercase tracking-wider block mb-1.5">
                  Saldo aktual sebenarnya <span className="text-loss">*</span>
                </label>
                <div className="relative">
                  <span className="absolute left-4 top-1/2 -translate-y-1/2 text-2xl font-extrabold text-subtle font-display">
                    Rp
                  </span>
                  <input
                    type="text"
                    inputMode="numeric"
                    autoFocus
                    value={
                      rawActualBalance !== ""
                        ? parseInt(rawActualBalance, 10).toLocaleString("id-ID")
                        : ""
                    }
                    onChange={(e) => {
                      setRawActualBalance(e.target.value.replace(/\D/g, ""));
                      setErrorMsg("");
                    }}
                    placeholder="0"
                    className="w-full pl-14 pr-4 py-3 text-3xl font-extrabold font-display rounded-2xl border border-line bg-canvas focus:bg-white text-ink focus:border-ink focus:outline-none tabular-nums tracking-tight"
                  />
                </div>
              </div>

              {difference !== 0 && (
                <div className="p-3.5 rounded-2xl bg-neutral-soft flex items-center justify-between text-xs">
                  <span className="font-bold text-muted">Selisih penyesuaian</span>
                  <strong
                    className={`text-sm font-display tabular-nums ${
                      difference > 0 ? "text-gain" : "text-loss"
                    }`}
                  >
                    {difference > 0 ? "+" : "-"}
                    {formatRupiah(Math.abs(difference))}
                  </strong>
                </div>
              )}
            </div>

            {/* Optional Note */}
            <div className="rounded-3xl bg-white border border-line p-4 sm:p-5">
              <label className="text-xs font-bold text-muted uppercase tracking-wider block mb-1.5">
                Catatan koreksi (Opsional)
              </label>
              <input
                type="text"
                value={note}
                onChange={(e) => setNote(e.target.value)}
                placeholder="Contoh: Selisih bunga bank, lupa catat parkir..."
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
              form="wallet-adjustment-form"
              disabled={loading || difference === 0 || rawActualBalance === ""}
              className="flex-1 h-12 rounded-full bg-lime hover:bg-lime-hover text-ink text-sm font-extrabold transition-all active:scale-[0.98] disabled:opacity-50 cursor-pointer"
            >
              {loading ? "Menyimpan..." : "Simpan koreksi"}
            </button>
          </div>
        </div>
      </div>

      <ConfirmDialog
        isOpen={showConfirmAlert}
        title="Konfirmasi Selisih Besar"
        description={`Anda akan menyesuaikan saldo "${wallet.name}" dengan selisih ${
          difference > 0 ? "+" : "-"
        }${formatRupiah(Math.abs(difference))} menjadi ${formatRupiah(
          actualBalance
        )}. Pastikan angka sudah benar.`}
        confirmText="Ya, Sesuaikan"
        cancelText="Periksa Lagi"
        variant="warning"
        loading={loading}
        onConfirm={executeAdjustment}
        onClose={() => setShowConfirmAlert(false)}
      />
    </>
  );
}
