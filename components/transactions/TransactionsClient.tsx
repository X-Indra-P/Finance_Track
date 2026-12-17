// components/transactions/TransactionsClient.tsx
"use client";

import { useMemo, useState, useEffect, useTransition } from "react";
import { useRouter, usePathname } from "next/navigation";
import { formatRupiah } from "@/lib/utils/currency";
import { formatDayHeader, formatTime } from "@/lib/utils/date";
import {
  Search,
  Plus,
  RotateCcw,
  ChevronLeft,
  ChevronRight,
  Trash2,
  Pencil,
  ArrowLeftRight,
} from "lucide-react";
import { format } from "date-fns";
import { id as localeId } from "date-fns/locale";
import { createClient } from "@/lib/supabase/client";
import ProgressBar from "@/components/ui/ProgressBar";
import ConfirmDialog from "@/components/ui/ConfirmDialog";
import WalletTransferModal from "@/components/wallets/WalletTransferModal";
import Button from "@/components/ui/Button";
import Chip from "@/components/ui/Chip";
import EmptyState from "@/components/ui/EmptyState";
import MonthPicker from "@/components/ui/MonthPicker";
import { useToast } from "@/components/ui/ToastProvider";
import { useTransactionModal } from "@/components/transactions/TransactionModalProvider";
import {
  isNonOperationalTransaction,
  isTransferTransaction,
  isBalanceResetTransaction,
  isBalanceAdjustmentTransaction,
} from "@/lib/utils/transaction";
import { getCategoryEmoji } from "@/lib/utils/category";

interface Props {
  userId?: string;
  transactions: any[];
  totalCount: number;
  currentPage: number;
  perPage: number;
  totalIncome: number;
  totalExpense: number;
  wallets: any[];
  categories: { id: string; name: string }[];
  currentParams: Record<string, string | undefined>;
}

const FIELD =
  "h-11 rounded-full border border-line bg-white px-4 text-sm font-medium text-ink focus:outline-none focus:border-ink focus-visible:ring-2 focus-visible:ring-ink/10 cursor-pointer";

function getPageNumbers(current: number, total: number) {
  const pages: number[] = [];
  const start = Math.max(1, Math.min(current - 2, total - 4));
  const end = Math.min(total, start + 4);
  for (let p = start; p <= end; p++) pages.push(p);
  return pages;
}

export default function TransactionsClient({
  userId,
  transactions,
  totalCount,
  currentPage,
  perPage,
  totalIncome,
  totalExpense,
  wallets,
  categories,
  currentParams,
}: Props) {
  const router = useRouter();
  const pathname = usePathname();
  const supabase = createClient();
  const { showSuccess, showError, setGlobalLoading } = useToast();
  const { openTransactionModal, openEditTransactionModal } = useTransactionModal();
  const [isPending, startTransition] = useTransition();

  const cashflow = totalIncome - totalExpense;
  const totalPages = Math.ceil(totalCount / perPage);

  const [currentMonth, setCurrentMonth] = useState(currentParams.month ?? "");
  const [searchQuery, setSearchQuery] = useState(currentParams.q ?? "");

  // Crucial alert for deleting transaction
  const [txToDelete, setTxToDelete] = useState<any | null>(null);
  const [isDeleting, setIsDeleting] = useState(false);

  // Transfer modal state
  const [isTransferModalOpen, setIsTransferModalOpen] = useState(false);

  useEffect(() => {
    if (!currentParams.month) {
      const now = new Date();
      setCurrentMonth(`${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, "0")}`);
    } else {
      setCurrentMonth(currentParams.month);
    }
  }, [currentParams.month]);

  /* ── Parameter updates with Progress Bar feedback ── */
  const updateParam = (key: string, value: string | null) => {
    setGlobalLoading(true);
    startTransition(() => {
      const params = new URLSearchParams(currentParams as Record<string, string>);
      if (value) params.set(key, value);
      else params.delete(key);
      params.delete("page");
      router.push(`${pathname}?${params.toString()}`);
    });
  };

  const handleSearchSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    updateParam("q", searchQuery.trim() || null);
  };

  const goPage = (p: number) => {
    setGlobalLoading(true);
    startTransition(() => {
      const params = new URLSearchParams(currentParams as Record<string, string>);
      params.set("page", p.toString());
      router.push(`${pathname}?${params.toString()}`);
    });
  };

  const resetFilters = () => {
    setGlobalLoading(true);
    setSearchQuery("");
    startTransition(() => {
      router.push(pathname);
    });
  };

  const hasActiveFilters = Boolean(
    currentParams.type ||
      currentParams.wallet ||
      currentParams.category ||
      currentParams.q ||
      currentParams.month
  );

  /* ── Delete Transaction (Crucial Action) ── */
  const handleDeleteConfirm = async () => {
    if (!txToDelete) return;
    setIsDeleting(true);
    setGlobalLoading(true);

    try {
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      const { error } = await (supabase as any)
        .from("transactions")
        .delete()
        .eq("id", txToDelete.id);

      setIsDeleting(false);
      setGlobalLoading(false);

      if (!error) {
        showSuccess(
          "Transaksi Dihapus",
          `Catatan ${txToDelete.note || txToDelete.categories?.name} berhasil dihapus dan saldo diperbarui.`
        );
        setTxToDelete(null);
        router.refresh();
      } else {
        showError("Gagal Menghapus Transaksi", error.message || "Silakan coba lagi.");
      }
    } catch (err: unknown) {
      setIsDeleting(false);
      setGlobalLoading(false);
      const msg = err instanceof Error ? err.message : "Terjadi kesalahan.";
      showError("Gagal Menghapus", msg);
    }
  };

  /* ── Group transactions by day ── */
  const grouped = useMemo(() => {
    const map: Record<string, any[]> = {};
    transactions.forEach((tx) => {
      const day = tx.transaction_date.slice(0, 10);
      if (!map[day]) map[day] = [];
      map[day].push(tx);
    });
    return Object.entries(map).sort(([a], [b]) => (a < b ? 1 : -1));
  }, [transactions]);

  /* ── Month label ── */
  const monthLabel = useMemo(() => {
    if (!currentMonth) return "";
    const [y, m] = currentMonth.split("-");
    if (!y || !m) return "";
    const d = new Date(parseInt(y, 10), parseInt(m, 10) - 1, 1);
    return format(d, "MMMM yyyy", { locale: localeId });
  }, [currentMonth]);

  const activeType = currentParams.type ?? "all";

  return (
    <div className="space-y-6 sm:space-y-8 animate-rise-in">
      {/* ── Header ── */}
      <div className="flex items-end justify-between gap-4">
        <div className="min-w-0">
          <p className="text-xs sm:text-sm font-medium text-muted capitalize">
            {monthLabel || "\u00A0"}
          </p>
          <h1 className="text-3xl sm:text-4xl font-extrabold text-ink font-display tracking-tight mt-1">
            Riwayat
          </h1>
        </div>
        <div className="flex items-center gap-2 flex-shrink-0">
          {wallets.length >= 2 && (
            <Button variant="outline" size="md" onClick={() => setIsTransferModalOpen(true)}>
              <ArrowLeftRight className="w-4 h-4" />
              <span className="hidden sm:inline">Transfer</span>
            </Button>
          )}
          <Button onClick={() => openTransactionModal()} className="md:hidden">
            <Plus className="w-4 h-4 stroke-[2.5]" />
            Catat
          </Button>
        </div>
      </div>

      {/* ── Summary ── */}
      <div className="grid grid-cols-2 md:grid-cols-3 gap-3 sm:gap-4">
        <div className="rounded-[1.75rem] bg-white border border-line p-5">
          <p className="text-xs sm:text-sm font-bold text-muted">Pemasukan</p>
          <p className="text-xl sm:text-2xl font-extrabold font-display tabular-nums text-gain mt-2 break-words">
            +{formatRupiah(totalIncome)}
          </p>
        </div>
        <div className="rounded-[1.75rem] bg-white border border-line p-5">
          <p className="text-xs sm:text-sm font-bold text-muted">Pengeluaran</p>
          <p className="text-xl sm:text-2xl font-extrabold font-display tabular-nums text-loss mt-2 break-words">
            -{formatRupiah(totalExpense)}
          </p>
        </div>
        <div className="col-span-2 md:col-span-1 rounded-[1.75rem] bg-lime p-5">
          <p className="text-xs sm:text-sm font-bold text-ink/70">Arus kas</p>
          <p className="text-xl sm:text-2xl font-extrabold font-display tabular-nums text-ink mt-2 break-words">
            {cashflow >= 0 ? "+" : "-"}
            {formatRupiah(Math.abs(cashflow))}
          </p>
        </div>
      </div>

      {/* ── Filters ── */}
      <section aria-label="Filter transaksi" className="space-y-3">
        <form onSubmit={handleSearchSubmit} className="relative">
          <Search className="absolute left-5 top-1/2 -translate-y-1/2 w-4 h-4 text-muted pointer-events-none" />
          <input
            type="search"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Cari catatan atau kategori…"
            aria-label="Cari transaksi"
            className="w-full h-12 pl-12 pr-24 rounded-full border border-line bg-white text-sm text-ink placeholder:text-subtle focus:outline-none focus:border-ink focus-visible:ring-2 focus-visible:ring-ink/10"
          />
          {searchQuery && (
            <button
              type="submit"
              className="absolute right-1.5 top-1/2 -translate-y-1/2 h-9 px-4 rounded-full bg-ink text-white text-xs font-bold cursor-pointer"
            >
              Cari
            </button>
          )}
        </form>

        {/* Type chips (scrollable on mobile) */}
        <div className="flex items-center gap-2 overflow-x-auto no-scrollbar -mx-4 px-4 sm:mx-0 sm:px-0">
          {(["all", "income", "expense"] as const).map((f) => (
            <Chip
              key={f}
              active={activeType === f}
              onClick={() => updateParam("type", f === "all" ? null : f)}
            >
              {f === "all" ? "Semua" : f === "income" ? "Pemasukan" : "Pengeluaran"}
            </Chip>
          ))}
          {hasActiveFilters && (
            <button
              type="button"
              onClick={resetFilters}
              className="inline-flex items-center gap-1.5 h-9 px-4 rounded-full text-xs font-bold text-loss bg-loss-soft whitespace-nowrap cursor-pointer ml-auto"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              Reset
            </button>
          )}
        </div>

        <div className="grid grid-cols-2 lg:grid-cols-3 gap-2.5">
          <div className="col-span-2 lg:col-span-1">
            <MonthPicker
              value={currentMonth}
              onChange={(next) => updateParam("month", next)}
              fullWidth
              align="left"
            />
          </div>

          <select
            aria-label="Filter dompet"
            value={currentParams.wallet ?? ""}
            onChange={(e) => updateParam("wallet", e.target.value || null)}
            className={FIELD}
          >
            <option value="">Semua dompet</option>
            {wallets.map((w) => (
              <option key={w.id} value={w.id}>
                {w.name}
              </option>
            ))}
          </select>

          <select
            aria-label="Filter kategori"
            value={currentParams.category ?? ""}
            onChange={(e) => updateParam("category", e.target.value || null)}
            className={FIELD}
          >
            <option value="">Semua kategori</option>
            {categories.map((c) => (
              <option key={c.id} value={c.id}>
                {c.name}
              </option>
            ))}
          </select>
        </div>
      </section>

      {/* ── Transaction list ── */}
      <section aria-label="Daftar transaksi" className="space-y-5">
        {isPending && (
          <div className="rounded-full overflow-hidden">
            <ProgressBar height="h-1" />
          </div>
        )}

        {grouped.length === 0 ? (
          <div className="rounded-[2rem] bg-white border border-line">
            <EmptyState
              emoji="🔍"
              title="Tidak ada transaksi"
              description="Coba ubah filter atau catat transaksi baru untuk periode ini."
              action={
                <Button onClick={() => openTransactionModal()}>
                  <Plus className="w-4 h-4 stroke-[2.5]" />
                  Catat sekarang
                </Button>
              }
            />
          </div>
        ) : (
          <>
            {grouped.map(([day, txs]) => {
              const daySubtotal = txs.reduce((s, t) => {
                if (isNonOperationalTransaction(t)) return s;
                return s + (t.type === "income" ? t.amount : -t.amount);
              }, 0);

              return (
                <div key={day}>
                  <div className="flex items-center justify-between px-2 mb-2">
                    <h3 className="text-sm font-bold text-ink">{formatDayHeader(day)}</h3>
                    <span
                      className={`text-xs font-bold tabular-nums ${
                        daySubtotal >= 0 ? "text-gain" : "text-loss"
                      }`}
                    >
                      {daySubtotal >= 0 ? "+" : "-"}
                      {formatRupiah(Math.abs(daySubtotal))}
                    </span>
                  </div>

                  <ul className="rounded-[1.75rem] bg-white border border-line divide-y divide-line">
                    {txs.map((tx) => {
                      const isTransfer = isTransferTransaction(tx);
                      const isReset = isBalanceResetTransaction(tx);
                      const isAdjustment = isBalanceAdjustmentTransaction(tx) && !isReset;
                      const neutral = isReset || isAdjustment;
                      const emoji = getCategoryEmoji(tx.categories?.name, tx.categories?.icon);
                      const label = isTransfer
                        ? tx.type === "income"
                          ? "Transfer masuk"
                          : "Transfer keluar"
                        : isReset
                        ? "Reset saldo"
                        : isAdjustment
                        ? "Koreksi saldo"
                        : tx.categories?.name;

                      const amountClass = isTransfer
                        ? "text-move"
                        : neutral
                        ? "text-muted"
                        : tx.type === "income"
                        ? "text-gain"
                        : "text-ink";
                      const bubbleClass = isTransfer
                        ? "bg-move-soft"
                        : neutral
                        ? "bg-neutral-soft"
                        : tx.type === "income"
                        ? "bg-gain-soft"
                        : "bg-loss-soft";

                      return (
                        <li key={tx.id} className="flex items-center gap-3 pl-4 pr-2.5 sm:pl-5 sm:pr-4 py-3.5">
                          <span
                            className={`w-11 h-11 rounded-full flex items-center justify-center text-lg flex-shrink-0 ${bubbleClass}`}
                            aria-hidden="true"
                          >
                            {emoji ?? tx.categories?.name?.[0]?.toUpperCase() ?? "•"}
                          </span>

                          <div className="flex-1 min-w-0">
                            <p className="text-sm sm:text-base font-bold text-ink truncate">
                              {tx.note || tx.categories?.name || "Transaksi"}
                            </p>
                            <p className="text-xs text-muted truncate mt-0.5">
                              {label} · {tx.wallets?.name} · {formatTime(tx.transaction_date)}
                            </p>
                          </div>

                          <p
                            className={`text-sm sm:text-base font-extrabold font-display tabular-nums flex-shrink-0 ${amountClass}`}
                          >
                            {tx.type === "income" ? "+" : "-"}
                            {formatRupiah(tx.amount)}
                          </p>

                          {/* Direct Edit & Delete Actions */}
                          <div className="flex items-center gap-0.5 flex-shrink-0">
                            {!isTransfer && !neutral && (
                              <button
                                type="button"
                                onClick={() =>
                                  openEditTransactionModal({
                                    id: tx.id,
                                    type: tx.type,
                                    amount: tx.amount,
                                    wallet_id: tx.wallet_id,
                                    category_id: tx.category_id,
                                    note: tx.note,
                                    transaction_date: tx.transaction_date,
                                  })
                                }
                                className="w-9 h-9 rounded-full flex items-center justify-center text-muted hover:bg-neutral-soft hover:text-ink transition-colors cursor-pointer"
                                aria-label="Edit transaksi"
                                title="Edit transaksi"
                              >
                                <Pencil className="w-4 h-4" />
                              </button>
                            )}
                            <button
                              type="button"
                              onClick={() => setTxToDelete(tx)}
                              className="w-9 h-9 rounded-full flex items-center justify-center text-muted hover:bg-loss-soft hover:text-loss transition-colors cursor-pointer"
                              aria-label="Hapus transaksi ini"
                              title="Hapus transaksi ini"
                            >
                              <Trash2 className="w-4 h-4" />
                            </button>
                          </div>
                        </li>
                      );
                    })}
                  </ul>
                </div>
              );
            })}

            {/* Pagination */}
            <div className="flex flex-col sm:flex-row items-center justify-between gap-3 pt-2">
              <p className="text-xs sm:text-sm text-muted">
                Menampilkan {(currentPage - 1) * perPage + 1}–
                {Math.min(currentPage * perPage, totalCount)} dari{" "}
                <strong className="text-ink">{totalCount}</strong> transaksi
              </p>
              {totalPages > 1 && (
                <nav aria-label="Halaman" className="flex items-center gap-1.5">
                  <button
                    type="button"
                    onClick={() => goPage(currentPage - 1)}
                    disabled={currentPage === 1}
                    aria-label="Halaman sebelumnya"
                    className="w-10 h-10 rounded-full border border-line bg-white flex items-center justify-center disabled:opacity-40 hover:border-line-strong transition-colors cursor-pointer"
                  >
                    <ChevronLeft className="w-4 h-4" />
                  </button>
                  {getPageNumbers(currentPage, totalPages).map((p) => (
                    <button
                      key={p}
                      type="button"
                      onClick={() => goPage(p)}
                      aria-current={p === currentPage ? "page" : undefined}
                      className={`w-10 h-10 rounded-full text-sm font-bold transition-colors cursor-pointer ${
                        p === currentPage
                          ? "bg-ink text-white"
                          : "border border-line bg-white text-muted hover:text-ink"
                      }`}
                    >
                      {p}
                    </button>
                  ))}
                  <button
                    type="button"
                    onClick={() => goPage(currentPage + 1)}
                    disabled={currentPage === totalPages}
                    aria-label="Halaman berikutnya"
                    className="w-10 h-10 rounded-full border border-line bg-white flex items-center justify-center disabled:opacity-40 hover:border-line-strong transition-colors cursor-pointer"
                  >
                    <ChevronRight className="w-4 h-4" />
                  </button>
                </nav>
              )}
            </div>
          </>
        )}
      </section>

      {/* ── Crucial action alert: delete transaction ── */}
      <ConfirmDialog
        isOpen={!!txToDelete}
        title="Hapus Catatan Transaksi?"
        description={
          txToDelete
            ? `Apakah Anda yakin ingin menghapus catatan "${
                txToDelete.note || txToDelete.categories?.name
              }" sebesar ${formatRupiah(
                txToDelete.amount
              )}? Saldo dompet "${txToDelete.wallets?.name}" akan disesuaikan otomatis dan tindakan ini tidak dapat dibatalkan.`
            : ""
        }
        confirmText="Hapus Transaksi"
        cancelText="Batal"
        variant="destructive"
        iconType="trash"
        loading={isDeleting}
        onConfirm={handleDeleteConfirm}
        onClose={() => setTxToDelete(null)}
      />

      {/* ── Wallet transfer modal ── */}
      <WalletTransferModal
        isOpen={isTransferModalOpen}
        onClose={() => setIsTransferModalOpen(false)}
        wallets={wallets}
        userId={userId}
      />
    </div>
  );
}
