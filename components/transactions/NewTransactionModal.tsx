// components/transactions/NewTransactionModal.tsx
"use client";

import { useState, useEffect, useCallback } from "react";
import { useRouter } from "next/navigation";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import {
  X,
  ArrowUpRight,
  ArrowDownLeft,
  Plus,
  Check,
  AlertTriangle,
  Wallet as WalletIcon,
} from "lucide-react";
import { createClient } from "@/lib/supabase/client";
import type { Wallet, Category } from "@/types/database";
import { formatRupiah } from "@/lib/utils/currency";
import { getCategoryEmoji } from "@/lib/utils/category";
import ProgressBar from "@/components/ui/ProgressBar";
import ConfirmDialog from "@/components/ui/ConfirmDialog";
import Skeleton from "@/components/ui/Skeleton";
import WalletModal from "@/components/wallets/WalletModal";
import CategoryModal from "@/components/categories/CategoryModal";
import { useToast } from "@/components/ui/ToastProvider";

const schema = z.object({
  type: z.enum(["income", "expense"]),
  amount: z.number().positive("Nominal harus lebih dari 0"),
  wallet_id: z.string().uuid("Pilih dompet"),
  category_id: z.string().uuid("Pilih kategori"),
  note: z.string().optional(),
  transaction_date: z.string().min(1),
});

type FormData = z.infer<typeof schema>;

const QUICK_AMOUNTS = [
  { value: 20_000, label: "+20rb" },
  { value: 50_000, label: "+50rb" },
  { value: 100_000, label: "+100rb" },
  { value: 500_000, label: "+500rb" },
];

function formatLocalDateTime(date: Date) {
  const pad = (n: number) => n.toString().padStart(2, "0");
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}T${pad(date.getHours())}:${pad(date.getMinutes())}`;
}

export interface EditableTransaction {
  id: string;
  type: "income" | "expense";
  amount: number;
  wallet_id: string;
  category_id: string;
  note?: string | null;
  transaction_date: string;
}

interface Props {
  isOpen: boolean;
  onClose: () => void;
  defaultType?: "income" | "expense";
  editingTx?: EditableTransaction | null;
}

export default function NewTransactionModal({
  isOpen,
  onClose,
  defaultType = "expense",
  editingTx = null,
}: Props) {
  const router = useRouter();
  const supabase = createClient();
  const { showSuccess, showError, setGlobalLoading } = useToast();

  const [userId, setUserId] = useState<string>("");
  const [walletList, setWalletList] = useState<Wallet[]>([]);
  const [categoryList, setCategoryList] = useState<Category[]>([]);
  const [fetching, setFetching] = useState(false);
  const [loading, setLoading] = useState(false);
  const [rawAmount, setRawAmount] = useState("");

  const [isWalletModalOpen, setIsWalletModalOpen] = useState(false);
  const [isCategoryModalOpen, setIsCategoryModalOpen] = useState(false);

  // Crucial alert state for deficit or large transaction
  const [pendingSubmitData, setPendingSubmitData] = useState<FormData | null>(null);
  const [isConfirmAlertOpen, setIsConfirmAlertOpen] = useState(false);
  const [confirmDialogDetails, setConfirmDialogDetails] = useState({
    title: "",
    description: "",
    variant: "warning" as "warning" | "destructive" | "default",
    confirmText: "Lanjutkan Catat",
  });

  const {
    handleSubmit,
    watch,
    setValue,
    reset,
    formState: { errors },
  } = useForm<FormData>({
    resolver: zodResolver(schema),
    defaultValues: {
      type: defaultType,
      amount: 0,
      wallet_id: "",
      category_id: "",
      note: "",
      transaction_date: "",
    },
  });

  const loadData = useCallback(async () => {
    setFetching(true);
    try {
      const {
        data: { user },
      } = await supabase.auth.getUser();
      if (!user) {
        setFetching(false);
        return;
      }
      setUserId(user.id);

      const [{ data: wallets }, { data: categories }] = await Promise.all([
        supabase
          .from("wallets")
          .select("*")
          .eq("user_id", user.id)
          .eq("is_active", true)
          .order("created_at"),
        supabase
          .from("categories")
          .select("*")
          .or(`user_id.is.null,user_id.eq.${user.id}`)
          .order("is_default", { ascending: false }),
      ]);

      const activeWallets = (wallets as Wallet[]) ?? [];
      setWalletList(activeWallets);
      setCategoryList((categories as Category[]) ?? []);

      if (editingTx?.wallet_id) {
        setValue("wallet_id", editingTx.wallet_id);
      } else if (activeWallets.length > 0) {
        setValue("wallet_id", activeWallets[0].id);
      }
    } catch {
      showError("Gagal memuat data", "Tidak dapat mengambil daftar dompet dan kategori.");
    } finally {
      setFetching(false);
    }
  }, [supabase, setValue, showError, editingTx]);

  useEffect(() => {
    if (isOpen) {
      if (editingTx) {
        const rounded = Math.round(editingTx.amount || 0);
        setRawAmount(rounded > 0 ? rounded.toString() : "");
        reset({
          type: editingTx.type,
          amount: rounded,
          wallet_id: editingTx.wallet_id,
          category_id: editingTx.category_id,
          note: editingTx.note || "",
          transaction_date: formatLocalDateTime(new Date(editingTx.transaction_date)),
        });
      } else {
        setRawAmount("");
        reset({
          type: defaultType,
          amount: 0,
          wallet_id: "",
          category_id: "",
          note: "",
          transaction_date: formatLocalDateTime(new Date()),
        });
      }
      loadData();
    }
  }, [isOpen, defaultType, editingTx, reset, loadData]);

  // Escape to close
  useEffect(() => {
    if (!isOpen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape" && !loading && !isConfirmAlertOpen) {
        onClose();
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [isOpen, loading, isConfirmAlertOpen, onClose]);

  if (!isOpen) return null;

  const selectedType = watch("type");
  const selectedWalletId = watch("wallet_id");
  const selectedCategory = watch("category_id");
  const currentAmount = watch("amount");

  const selectedWallet = walletList.find((w) => w.id === selectedWalletId);
  const effectiveAvailableBalance = selectedWallet
    ? (selectedWallet.balance || 0) +
      (editingTx && editingTx.wallet_id === selectedWallet.id
        ? editingTx.type === "expense"
          ? editingTx.amount
          : -editingTx.amount
        : 0)
    : 0;

  const isDeficit =
    selectedType === "expense" &&
    Boolean(selectedWallet) &&
    currentAmount > 0 &&
    currentAmount > effectiveAvailableBalance;

  const filteredCategories = categoryList.filter(
    (c) => c.type === selectedType || c.type === "both"
  );

  const handleAmountChange = (val: string) => {
    const numeric = val.replace(/\D/g, "");
    setRawAmount(numeric);
    setValue("amount", numeric ? parseInt(numeric, 10) : 0, { shouldValidate: true });
  };

  const addQuickAmount = (n: number) => {
    const next = currentAmount + n;
    setRawAmount(next.toString());
    setValue("amount", next, { shouldValidate: true });
  };

  const executeSave = async (data: FormData) => {
    if (!userId) return;
    setLoading(true);
    setGlobalLoading(true);

    const payload = {
      wallet_id: data.wallet_id,
      category_id: data.category_id,
      type: data.type as "income" | "expense",
      amount: data.amount,
      note: data.note?.trim() || null,
      transaction_date: new Date(data.transaction_date).toISOString(),
    };

    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const { error } = editingTx
      ? await (supabase as any)
          .from("transactions")
          .update(payload)
          .eq("id", editingTx.id)
          .eq("user_id", userId)
      : await (supabase as any).from("transactions").insert({
          ...payload,
          user_id: userId,
          status: "completed" as const,
        });

    setLoading(false);
    setGlobalLoading(false);

    if (!error) {
      showSuccess(
        editingTx ? "Transaksi Diperbarui!" : "Transaksi Berhasil Dicatat!",
        `${data.type === "income" ? "Pemasukan" : "Pengeluaran"} ${formatRupiah(data.amount)} ${
          editingTx ? "berhasil disimpan." : "tercatat."
        }`
      );
      setIsConfirmAlertOpen(false);
      setPendingSubmitData(null);
      router.refresh();
      onClose();
    } else {
      showError(
        editingTx ? "Gagal Memperbarui Transaksi" : "Gagal Mencatat Transaksi",
        error.message || "Silakan coba lagi."
      );
    }
  };

  const onSubmit = (data: FormData) => {
    const wallet = walletList.find((w) => w.id === data.wallet_id);
    const available = wallet
      ? (wallet.balance || 0) +
        (editingTx && editingTx.wallet_id === wallet.id
          ? editingTx.type === "expense"
            ? editingTx.amount
            : -editingTx.amount
          : 0)
      : 0;

    // Crucial alert: expense exceeds wallet balance
    if (data.type === "expense" && wallet && data.amount > available) {
      setPendingSubmitData(data);
      setConfirmDialogDetails({
        title: "Peringatan Saldo Defisit",
        description: `Saldo tersedia pada dompet "${wallet.name}" sebesar ${formatRupiah(
          available
        )}, sedangkan pengeluaran sebesar ${formatRupiah(
          data.amount
        )}. Melanjutkan akan membuat saldo dompet menjadi minus (-${formatRupiah(
          data.amount - available
        )}). Tetap lanjutkan?`,
        variant: "warning",
        confirmText: "Ya, Tetap Simpan",
      });
      setIsConfirmAlertOpen(true);
      return;
    }

    // Crucial alert: very large amount >= 10,000,000
    if (data.amount >= 10_000_000) {
      setPendingSubmitData(data);
      setConfirmDialogDetails({
        title: "Konfirmasi Nominal Transaksi Besar",
        description: `Anda akan mencatat transaksi ${
          data.type === "income" ? "pemasukan" : "pengeluaran"
        } sebesar ${formatRupiah(
          data.amount
        )}. Pastikan nominal dan jumlah digit nol sudah sesuai.`,
        variant: "default",
        confirmText: "Konfirmasi Catat",
      });
      setIsConfirmAlertOpen(true);
      return;
    }

    executeSave(data);
  };

  return (
    <>
      <div
        className="fixed inset-0 z-50 flex items-end sm:items-center justify-center p-0 sm:p-4 bg-black/60 backdrop-blur-xs animate-in fade-in duration-150"
        onClick={loading ? undefined : onClose}
        role="dialog"
        aria-modal="true"
        aria-label="Catat transaksi baru"
      >
        <div
          className="w-full sm:w-[560px] sm:max-w-[94vw] bg-canvas rounded-t-[2rem] sm:rounded-[2rem] border border-line shadow-2xl max-h-[92vh] sm:max-h-[88vh] flex flex-col overflow-hidden animate-in slide-in-from-bottom-4 duration-200"
          onClick={(e) => e.stopPropagation()}
        >
          {/* Mobile drag handle */}
          <div className="sm:hidden flex justify-center pt-2.5 pb-1 flex-shrink-0 bg-white">
            <div className="w-10 h-1 rounded-full bg-line-strong" />
          </div>

          <ProgressBar loading={loading || fetching} height="h-1" />

          {/* Header */}
          <div className="flex items-center justify-between px-5 py-3.5 sm:px-6 sm:py-4 bg-white border-b border-line flex-shrink-0">
            <div>
              <h2 className="text-lg sm:text-xl font-extrabold text-ink font-display tracking-tight">
                {editingTx ? "Edit transaksi" : "Catat transaksi"}
              </h2>
              <p className="text-xs text-muted">
                {editingTx
                  ? "Perbarui nominal, dompet, kategori, atau waktu."
                  : "Masukkan nominal, dompet, dan kategori."}
              </p>
            </div>
            {!loading && (
              <button
                type="button"
                onClick={onClose}
                className="w-9 h-9 rounded-full bg-neutral-soft hover:bg-line flex items-center justify-center text-ink transition-colors cursor-pointer"
                aria-label="Tutup popup"
              >
                <X className="w-4 h-4" />
              </button>
            )}
          </div>

          {/* Scrollable Form Body */}
          <form
            id="quick-transaction-form"
            onSubmit={handleSubmit(onSubmit)}
            className="flex-1 overflow-y-auto p-5 sm:p-6 space-y-5"
          >
            {/* Type toggle */}
            <div className="p-1 rounded-full bg-white border border-line flex">
              {(["expense", "income"] as const).map((t) => {
                const active = selectedType === t;
                return (
                  <button
                    key={t}
                    type="button"
                    onClick={() => {
                      setValue("type", t);
                      setValue("category_id", "");
                    }}
                    className={`flex-1 flex items-center justify-center gap-2 h-11 rounded-full text-sm font-bold transition-all cursor-pointer ${
                      active
                        ? t === "expense"
                          ? "bg-loss text-white"
                          : "bg-gain text-white"
                        : "text-muted hover:text-ink"
                    }`}
                  >
                    {t === "expense" ? (
                      <>
                        <ArrowUpRight className="w-4 h-4" />
                        Pengeluaran
                      </>
                    ) : (
                      <>
                        <ArrowDownLeft className="w-4 h-4" />
                        Pemasukan
                      </>
                    )}
                  </button>
                );
              })}
            </div>

            {/* Amount Card */}
            <div className="rounded-3xl bg-white border border-line p-5 space-y-3.5">
              <div className="flex items-center justify-between gap-2">
                <label className="text-xs font-bold text-muted uppercase tracking-wider">
                  Nominal <span className="text-loss">*</span>
                </label>
                {selectedWallet && (
                  <span className="text-xs text-muted flex items-center gap-1.5">
                    <WalletIcon className="w-3.5 h-3.5" />
                    Saldo:{" "}
                    <strong className="text-ink tabular-nums">
                      {formatRupiah(selectedWallet.balance || 0)}
                    </strong>
                  </span>
                )}
              </div>

              <div className="relative">
                <span className="absolute left-4 top-1/2 -translate-y-1/2 text-2xl font-extrabold text-subtle font-display">
                  Rp
                </span>
                <input
                  type="text"
                  inputMode="numeric"
                  autoFocus
                  value={rawAmount ? parseInt(rawAmount, 10).toLocaleString("id-ID") : ""}
                  onChange={(e) => handleAmountChange(e.target.value)}
                  placeholder="0"
                  className={`w-full pl-14 pr-4 py-3 text-3xl font-extrabold font-display rounded-2xl border bg-canvas focus:bg-white focus:outline-none transition-colors tabular-nums tracking-tight ${
                    isDeficit
                      ? "border-amber-500 text-amber-900"
                      : "border-line text-ink focus:border-ink"
                  }`}
                />
              </div>

              {isDeficit && (
                <div className="p-3 rounded-2xl bg-amber-50 border border-amber-200 text-amber-900 text-xs flex items-start gap-2">
                  <AlertTriangle className="w-4 h-4 text-amber-600 flex-shrink-0 mt-0.5" />
                  <p>
                    Nominal melebihi saldo ({formatRupiah(selectedWallet?.balance || 0)}). Saldo
                    akan menjadi minus jika disimpan.
                  </p>
                </div>
              )}

              {errors.amount && (
                <p className="text-xs text-loss font-bold">{errors.amount.message}</p>
              )}

              {/* Quick amounts */}
              <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar pt-1">
                {QUICK_AMOUNTS.map(({ value, label }) => (
                  <button
                    key={value}
                    type="button"
                    onClick={() => addQuickAmount(value)}
                    className="h-8 px-3 rounded-full bg-neutral-soft hover:bg-line text-xs font-bold text-ink whitespace-nowrap transition-colors cursor-pointer active:scale-95"
                  >
                    {label}
                  </button>
                ))}
                {currentAmount > 0 && (
                  <button
                    type="button"
                    onClick={() => {
                      setRawAmount("");
                      setValue("amount", 0, { shouldValidate: true });
                    }}
                    className="h-8 px-3 rounded-full bg-loss-soft text-loss text-xs font-bold whitespace-nowrap cursor-pointer ml-auto"
                  >
                    Reset
                  </button>
                )}
              </div>
            </div>

            {/* Wallet selector */}
            <div className="space-y-2.5">
              <div className="flex items-center justify-between px-1">
                <label className="text-xs font-bold text-muted uppercase tracking-wider">
                  Dompet <span className="text-loss">*</span>
                </label>
                <button
                  type="button"
                  onClick={() => setIsWalletModalOpen(true)}
                  className="text-xs font-bold text-ink hover:underline flex items-center gap-1 cursor-pointer"
                >
                  <Plus className="w-3.5 h-3.5" /> Dompet baru
                </button>
              </div>

              {fetching ? (
                <div className="grid grid-cols-2 gap-2.5">
                  <Skeleton className="h-[70px]" />
                  <Skeleton className="h-[70px]" />
                </div>
              ) : walletList.length === 0 ? (
                <button
                  type="button"
                  onClick={() => setIsWalletModalOpen(true)}
                  className="w-full p-4 rounded-2xl border border-dashed border-line-strong bg-white text-sm font-bold text-ink hover:bg-neutral-soft cursor-pointer"
                >
                  + Tambah dompet terlebih dahulu
                </button>
              ) : (
                <div className="flex gap-2.5 overflow-x-auto no-scrollbar pb-1">
                  {walletList.map((w) => {
                    const active = selectedWalletId === w.id;
                    return (
                      <button
                        key={w.id}
                        type="button"
                        onClick={() => setValue("wallet_id", w.id, { shouldValidate: true })}
                        className={`min-w-[150px] p-3.5 rounded-2xl border text-left transition-all cursor-pointer flex flex-col justify-between gap-2 flex-shrink-0 ${
                          active
                            ? "border-ink bg-ink text-white"
                            : "border-line bg-white text-ink hover:border-line-strong"
                        }`}
                      >
                        <div className="flex items-center justify-between gap-2">
                          <span
                            className="w-6 h-6 rounded-full flex items-center justify-center text-white text-[11px] font-bold"
                            style={{ backgroundColor: w.color || "#111413" }}
                          >
                            {w.name[0]?.toUpperCase()}
                          </span>
                          {active && (
                            <span className="w-5 h-5 rounded-full bg-lime text-ink flex items-center justify-center">
                              <Check className="w-3 h-3 stroke-[3]" />
                            </span>
                          )}
                        </div>
                        <div>
                          <p className="text-xs font-bold truncate">{w.name}</p>
                          <p
                            className={`text-[11px] tabular-nums truncate ${
                              active ? "text-white/70" : "text-muted"
                            }`}
                          >
                            {formatRupiah(w.balance || 0)}
                          </p>
                        </div>
                      </button>
                    );
                  })}
                </div>
              )}
              {errors.wallet_id && (
                <p className="text-xs text-loss font-bold px-1">{errors.wallet_id.message}</p>
              )}
            </div>

            {/* Category selector */}
            <div className="space-y-2.5">
              <div className="flex items-center justify-between px-1">
                <label className="text-xs font-bold text-muted uppercase tracking-wider">
                  Kategori <span className="text-loss">*</span>
                </label>
                <button
                  type="button"
                  onClick={() => setIsCategoryModalOpen(true)}
                  className="text-xs font-bold text-ink hover:underline flex items-center gap-1 cursor-pointer"
                >
                  <Plus className="w-3.5 h-3.5" /> Kategori baru
                </button>
              </div>

              {fetching ? (
                <div className="flex flex-wrap gap-2">
                  <Skeleton className="h-10 w-28 rounded-full" />
                  <Skeleton className="h-10 w-32 rounded-full" />
                  <Skeleton className="h-10 w-24 rounded-full" />
                </div>
              ) : (
                <div className="flex flex-wrap gap-2">
                  {filteredCategories.map((c) => {
                    const active = selectedCategory === c.id;
                    const emoji = getCategoryEmoji(c.name, c.icon);
                    return (
                      <button
                        key={c.id}
                        type="button"
                        onClick={() => setValue("category_id", c.id, { shouldValidate: true })}
                        className={`inline-flex items-center gap-2 h-10 px-3.5 rounded-full border text-xs font-bold transition-all cursor-pointer active:scale-95 ${
                          active
                            ? "border-ink bg-ink text-white"
                            : "border-line bg-white text-ink hover:border-line-strong"
                        }`}
                      >
                        <span className="text-sm leading-none">
                          {emoji ?? c.name[0]?.toUpperCase()}
                        </span>
                        <span>{c.name}</span>
                      </button>
                    );
                  })}
                </div>
              )}
              {errors.category_id && (
                <p className="text-xs text-loss font-bold px-1">{errors.category_id.message}</p>
              )}
            </div>

            {/* Note & Date */}
            <div className="rounded-3xl bg-white border border-line p-4 sm:p-5 space-y-3.5">
              <div>
                <label className="text-xs font-bold text-muted uppercase tracking-wider block mb-1.5">
                  Catatan (Opsional)
                </label>
                <input
                  type="text"
                  placeholder="Contoh: Makan siang, Gaji bulanan, Kopi..."
                  value={watch("note") || ""}
                  onChange={(e) => setValue("note", e.target.value)}
                  className="w-full h-11 px-4 rounded-2xl border border-line bg-canvas focus:bg-white text-sm text-ink placeholder:text-subtle focus:border-ink focus:outline-none"
                />
              </div>

              <div>
                <label className="text-xs font-bold text-muted uppercase tracking-wider block mb-1.5">
                  Tanggal &amp; Waktu
                </label>
                <input
                  type="datetime-local"
                  value={watch("transaction_date")}
                  onChange={(e) => setValue("transaction_date", e.target.value)}
                  className="w-full h-11 px-4 rounded-2xl border border-line bg-canvas focus:bg-white text-sm text-ink focus:border-ink focus:outline-none"
                />
              </div>
            </div>
          </form>

          {/* Sticky Footer Actions */}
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
              form="quick-transaction-form"
              disabled={loading || fetching}
              className="flex-1 h-12 rounded-full bg-lime hover:bg-lime-hover text-ink text-sm font-extrabold transition-all active:scale-[0.98] disabled:opacity-50 cursor-pointer flex items-center justify-center gap-2"
            >
              {loading
                ? "Menyimpan..."
                : editingTx
                ? "Simpan perubahan"
                : "Simpan transaksi"}
            </button>
          </div>
        </div>
      </div>

      {/* Sub-modals */}
      <WalletModal
        isOpen={isWalletModalOpen}
        onClose={() => setIsWalletModalOpen(false)}
        userId={userId}
        onSuccess={(w) => {
          setWalletList((prev) => [...prev, w]);
          setValue("wallet_id", w.id, { shouldValidate: true });
        }}
      />

      <CategoryModal
        isOpen={isCategoryModalOpen}
        onClose={() => setIsCategoryModalOpen(false)}
        userId={userId}
        defaultType={selectedType}
        onSuccess={(c) => {
          setCategoryList((prev) => [...prev, c]);
          setValue("category_id", c.id, { shouldValidate: true });
        }}
      />

      {/* Crucial Alert Dialog */}
      <ConfirmDialog
        isOpen={isConfirmAlertOpen}
        title={confirmDialogDetails.title}
        description={confirmDialogDetails.description}
        confirmText={confirmDialogDetails.confirmText}
        cancelText="Periksa Kembali"
        variant={confirmDialogDetails.variant}
        loading={loading}
        onConfirm={() => {
          if (pendingSubmitData) {
            executeSave(pendingSubmitData);
          }
        }}
        onClose={() => {
          setIsConfirmAlertOpen(false);
          setPendingSubmitData(null);
        }}
      />
    </>
  );
}
