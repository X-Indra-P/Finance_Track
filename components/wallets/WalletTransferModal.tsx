// components/wallets/WalletTransferModal.tsx
"use client";

import { useState, useEffect } from "react";
import { useRouter } from "next/navigation";
import { X, ArrowLeftRight, ArrowRight, AlertTriangle } from "lucide-react";
import { createClient } from "@/lib/supabase/client";
import type { Wallet as WalletType } from "@/types/database";
import ProgressBar from "@/components/ui/ProgressBar";
import ConfirmDialog from "@/components/ui/ConfirmDialog";
import { useToast } from "@/components/ui/ToastProvider";
import { formatRupiah } from "@/lib/utils/currency";
import { executeWalletTransfer } from "@/lib/supabase/wallet-ops";

interface Props {
  isOpen: boolean;
  onClose: () => void;
  wallets: WalletType[];
  defaultSourceWalletId?: string;
  userId?: string;
  onSuccess?: () => void;
}

const QUICK_AMOUNTS = [
  { value: 50_000, label: "+50rb" },
  { value: 100_000, label: "+100rb" },
  { value: 250_000, label: "+250rb" },
  { value: 500_000, label: "+500rb" },
];

const ADMIN_FEE_PRESETS = [
  { label: "Gratis", amount: 0 },
  { label: "BI-FAST (2.500)", amount: 2500 },
  { label: "Online (6.500)", amount: 6500 },
];

export default function WalletTransferModal({
  isOpen,
  onClose,
  wallets,
  defaultSourceWalletId,
  userId,
  onSuccess,
}: Props) {
  const router = useRouter();
  const supabase = createClient();
  const { showSuccess, showError, setGlobalLoading } = useToast();

  const [sourceWalletId, setSourceWalletId] = useState("");
  const [destWalletId, setDestWalletId] = useState("");
  const [rawAmount, setRawAmount] = useState("");
  const [rawAdminFee, setRawAdminFee] = useState("0");
  const [note, setNote] = useState("");
  const [loading, setLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState("");
  const [showConfirmAlert, setShowConfirmAlert] = useState(false);

  useEffect(() => {
    if (isOpen && wallets.length > 0) {
      const initialSource =
        defaultSourceWalletId && wallets.some((w) => w.id === defaultSourceWalletId)
          ? defaultSourceWalletId
          : wallets[0].id;

      setSourceWalletId(initialSource);
      const firstOtherWallet = wallets.find((w) => w.id !== initialSource);
      setDestWalletId(firstOtherWallet ? firstOtherWallet.id : "");

      setRawAmount("");
      setRawAdminFee("0");
      setNote("");
      setErrorMsg("");
    }
  }, [isOpen, defaultSourceWalletId, wallets]);

  useEffect(() => {
    if (!isOpen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape" && !loading && !showConfirmAlert) onClose();
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [isOpen, loading, showConfirmAlert, onClose]);

  if (!isOpen) return null;

  const sourceWallet = wallets.find((w) => w.id === sourceWalletId);
  const destWallet = wallets.find((w) => w.id === destWalletId);

  const transferAmount = rawAmount !== "" ? parseInt(rawAmount, 10) : 0;
  const adminFee = rawAdminFee !== "" ? parseInt(rawAdminFee, 10) : 0;
  const totalDeduction = transferAmount + adminFee;

  const sourceBalance = sourceWallet?.balance || 0;
  const isInsufficientBalance = totalDeduction > sourceBalance;

  const swapWallets = () => {
    if (!destWalletId) return;
    const prevSource = sourceWalletId;
    setSourceWalletId(destWalletId);
    setDestWalletId(prevSource);
    setErrorMsg("");
  };

  const handleFormSubmit = (e: React.FormEvent) => {
    e.preventDefault();

    if (!sourceWalletId || !destWalletId) {
      setErrorMsg("Pilih dompet asal dan dompet tujuan.");
      return;
    }
    if (sourceWalletId === destWalletId) {
      setErrorMsg("Dompet asal dan tujuan tidak boleh sama.");
      return;
    }
    if (transferAmount <= 0) {
      setErrorMsg("Nominal transfer harus lebih dari Rp 0.");
      return;
    }
    if (isInsufficientBalance) {
      setErrorMsg(
        `Saldo dompet asal tidak mencukupi. Tersedia ${formatRupiah(
          sourceBalance
        )}, total penarikan ${formatRupiah(totalDeduction)}.`
      );
      return;
    }
    if (transferAmount >= 10_000_000) {
      setShowConfirmAlert(true);
      return;
    }

    executeTransfer();
  };

  const executeTransfer = async () => {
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

      await executeWalletTransfer(supabase, {
        sourceWalletId,
        destWalletId,
        amount: transferAmount,
        adminFee,
        note: note.trim() || undefined,
        userId: uid,
      });

      setLoading(false);
      setGlobalLoading(false);
      setShowConfirmAlert(false);

      showSuccess(
        "Transfer Berhasil!",
        `${formatRupiah(transferAmount)} dipindahkan dari ${sourceWallet?.name} ke ${destWallet?.name}.`
      );

      if (onSuccess) onSuccess();
      router.refresh();
      onClose();
    } catch (err: unknown) {
      setLoading(false);
      setGlobalLoading(false);
      const msg = err instanceof Error ? err.message : "Terjadi kesalahan saat transfer.";
      setErrorMsg(msg);
      showError("Gagal Transfer", msg);
    }
  };

  return (
    <>
      <div
        className="fixed inset-0 z-50 flex items-end sm:items-center justify-center p-0 sm:p-4 bg-black/60 backdrop-blur-xs animate-in fade-in duration-150"
        onClick={loading ? undefined : onClose}
        role="dialog"
        aria-modal="true"
        aria-label="Transfer antar dompet"
      >
        <div
          className="w-full sm:w-[540px] sm:max-w-[94vw] bg-canvas rounded-t-[2rem] sm:rounded-[2rem] border border-line shadow-2xl max-h-[92vh] sm:max-h-[88vh] flex flex-col overflow-hidden animate-in slide-in-from-bottom-4 duration-200"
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
                Transfer saldo
              </h3>
              <p className="text-xs text-muted">
                Pindahkan dana antar dompet (tidak masuk pemasukan/pengeluaran bulanan).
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
            id="wallet-transfer-form"
            onSubmit={handleFormSubmit}
            className="flex-1 overflow-y-auto p-5 sm:p-6 space-y-5"
          >
            {errorMsg && (
              <div className="p-3.5 rounded-2xl bg-loss-soft text-loss text-xs font-bold flex items-start gap-2">
                <AlertTriangle className="w-4 h-4 flex-shrink-0 mt-0.5" />
                <span>{errorMsg}</span>
              </div>
            )}

            {/* Source & Destination Wallets */}
            <div className="rounded-3xl bg-white border border-line p-4 sm:p-5 space-y-3">
              <div>
                <div className="flex items-center justify-between mb-1.5">
                  <label className="text-xs font-bold text-muted uppercase tracking-wider">
                    Dari dompet
                  </label>
                  {sourceWallet && (
                    <span className="text-xs text-muted tabular-nums">
                      Saldo: <strong className="text-ink">{formatRupiah(sourceBalance)}</strong>
                    </span>
                  )}
                </div>
                <select
                  value={sourceWalletId}
                  onChange={(e) => {
                    const newSource = e.target.value;
                    setSourceWalletId(newSource);
                    if (newSource === destWalletId) {
                      const other = wallets.find((w) => w.id !== newSource);
                      setDestWalletId(other?.id || "");
                    }
                    setErrorMsg("");
                  }}
                  className="w-full h-11 px-4 rounded-2xl border border-line bg-canvas text-sm font-bold text-ink focus:border-ink focus:outline-none cursor-pointer"
                >
                  {wallets.map((w) => (
                    <option key={w.id} value={w.id}>
                      {w.name} ({formatRupiah(w.balance || 0)})
                    </option>
                  ))}
                </select>
              </div>

              <div className="flex justify-center">
                <button
                  type="button"
                  onClick={swapWallets}
                  className="h-8 px-3 rounded-full bg-neutral-soft hover:bg-line text-xs font-bold text-ink inline-flex items-center gap-1.5 transition-colors cursor-pointer"
                >
                  <ArrowLeftRight className="w-3.5 h-3.5" /> Tukar posisi
                </button>
              </div>

              <div>
                <div className="flex items-center justify-between mb-1.5">
                  <label className="text-xs font-bold text-muted uppercase tracking-wider">
                    Ke dompet
                  </label>
                  {destWallet && (
                    <span className="text-xs text-muted tabular-nums">
                      Saldo: <strong className="text-ink">{formatRupiah(destWallet.balance || 0)}</strong>
                    </span>
                  )}
                </div>
                <select
                  value={destWalletId}
                  onChange={(e) => {
                    setDestWalletId(e.target.value);
                    setErrorMsg("");
                  }}
                  className="w-full h-11 px-4 rounded-2xl border border-line bg-canvas text-sm font-bold text-ink focus:border-ink focus:outline-none cursor-pointer"
                >
                  {wallets
                    .filter((w) => w.id !== sourceWalletId)
                    .map((w) => (
                      <option key={w.id} value={w.id}>
                        {w.name} ({formatRupiah(w.balance || 0)})
                      </option>
                    ))}
                </select>
              </div>
            </div>

            {/* Amount Card */}
            <div className="rounded-3xl bg-white border border-line p-5 space-y-3.5">
              <div className="flex items-center justify-between">
                <label className="text-xs font-bold text-muted uppercase tracking-wider">
                  Nominal transfer <span className="text-loss">*</span>
                </label>
                {sourceBalance > 0 && (
                  <button
                    type="button"
                    onClick={() => {
                      const max = Math.max(0, sourceBalance - adminFee);
                      setRawAmount(max.toString());
                      setErrorMsg("");
                    }}
                    className="text-xs font-bold text-move hover:underline cursor-pointer"
                  >
                    Kirim semua
                  </button>
                )}
              </div>

              <div className="relative">
                <span className="absolute left-4 top-1/2 -translate-y-1/2 text-2xl font-extrabold text-subtle font-display">
                  Rp
                </span>
                <input
                  type="text"
                  inputMode="numeric"
                  value={rawAmount ? parseInt(rawAmount, 10).toLocaleString("id-ID") : ""}
                  onChange={(e) => {
                    setRawAmount(e.target.value.replace(/\D/g, ""));
                    setErrorMsg("");
                  }}
                  placeholder="0"
                  className={`w-full pl-14 pr-4 py-3 text-3xl font-extrabold font-display rounded-2xl border bg-canvas focus:bg-white focus:outline-none tabular-nums tracking-tight ${
                    isInsufficientBalance
                      ? "border-loss text-loss"
                      : "border-line text-ink focus:border-ink"
                  }`}
                />
              </div>

              <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar pt-1">
                {QUICK_AMOUNTS.map(({ value, label }) => (
                  <button
                    key={value}
                    type="button"
                    onClick={() => {
                      setRawAmount((transferAmount + value).toString());
                      setErrorMsg("");
                    }}
                    className="h-8 px-3 rounded-full bg-neutral-soft hover:bg-line text-xs font-bold text-ink whitespace-nowrap cursor-pointer active:scale-95"
                  >
                    {label}
                  </button>
                ))}
                {transferAmount > 0 && (
                  <button
                    type="button"
                    onClick={() => setRawAmount("")}
                    className="h-8 px-3 rounded-full bg-loss-soft text-loss text-xs font-bold whitespace-nowrap cursor-pointer ml-auto"
                  >
                    Reset
                  </button>
                )}
              </div>
            </div>

            {/* Admin Fee & Note */}
            <div className="rounded-3xl bg-white border border-line p-4 sm:p-5 space-y-4">
              <div>
                <label className="text-xs font-bold text-muted uppercase tracking-wider block mb-2">
                  Biaya admin bank (Opsional)
                </label>
                <div className="flex flex-wrap gap-1.5 mb-2.5">
                  {ADMIN_FEE_PRESETS.map((preset) => (
                    <button
                      key={preset.amount}
                      type="button"
                      onClick={() => setRawAdminFee(preset.amount.toString())}
                      className={`h-8 px-3 rounded-full text-xs font-bold transition-colors cursor-pointer ${
                        adminFee === preset.amount
                          ? "bg-ink text-white"
                          : "bg-canvas text-muted hover:text-ink border border-line"
                      }`}
                    >
                      {preset.label}
                    </button>
                  ))}
                </div>
                <div className="relative">
                  <span className="absolute left-4 top-1/2 -translate-y-1/2 text-sm font-bold text-subtle">
                    Rp
                  </span>
                  <input
                    type="text"
                    inputMode="numeric"
                    value={adminFee ? adminFee.toLocaleString("id-ID") : "0"}
                    onChange={(e) => setRawAdminFee(e.target.value.replace(/\D/g, "") || "0")}
                    className="w-full h-11 pl-11 pr-4 rounded-2xl border border-line bg-canvas focus:bg-white text-sm font-bold tabular-nums text-ink focus:border-ink focus:outline-none"
                  />
                </div>
              </div>

              <div>
                <label className="text-xs font-bold text-muted uppercase tracking-wider block mb-1.5">
                  Catatan (Opsional)
                </label>
                <input
                  type="text"
                  value={note}
                  onChange={(e) => setNote(e.target.value)}
                  placeholder="Contoh: Top up GoPay, Sisihkan tabungan..."
                  className="w-full h-11 px-4 rounded-2xl border border-line bg-canvas focus:bg-white text-sm text-ink placeholder:text-subtle focus:border-ink focus:outline-none"
                />
              </div>
            </div>

            {/* Live Transfer Summary */}
            {transferAmount > 0 && sourceWallet && destWallet && (
              <div className="rounded-3xl bg-ink text-white p-4 sm:p-5 space-y-2 text-xs">
                <div className="flex items-center justify-between font-bold text-sm">
                  <span className="truncate">{sourceWallet.name}</span>
                  <ArrowRight className="w-4 h-4 text-lime flex-shrink-0 mx-2" />
                  <span className="truncate text-right">{destWallet.name}</span>
                </div>
                <div className="flex items-center justify-between text-white/70 pt-1 border-t border-white/10">
                  <span>Total dipotong dari {sourceWallet.name}</span>
                  <strong className="text-lime tabular-nums">{formatRupiah(totalDeduction)}</strong>
                </div>
              </div>
            )}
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
              form="wallet-transfer-form"
              disabled={loading || isInsufficientBalance || transferAmount <= 0}
              className="flex-1 h-12 rounded-full bg-lime hover:bg-lime-hover text-ink text-sm font-extrabold transition-all active:scale-[0.98] disabled:opacity-50 cursor-pointer"
            >
              {loading ? "Memproses..." : "Kirim saldo"}
            </button>
          </div>
        </div>
      </div>

      <ConfirmDialog
        isOpen={showConfirmAlert}
        title="Konfirmasi Transfer Besar"
        description={`Anda akan memindahkan dana sebesar ${formatRupiah(
          transferAmount
        )} dari "${sourceWallet?.name}" ke "${destWallet?.name}". Pastikan nominal sudah benar.`}
        confirmText="Ya, Transfer"
        cancelText="Periksa Lagi"
        variant="default"
        loading={loading}
        onConfirm={executeTransfer}
        onClose={() => setShowConfirmAlert(false)}
      />
    </>
  );
}
