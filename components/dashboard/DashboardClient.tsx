// components/dashboard/DashboardClient.tsx
"use client";

import { useMemo, useState, useEffect } from "react";
import { formatRupiah } from "@/lib/utils/currency";
import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  Tooltip,
  ResponsiveContainer,
  CartesianGrid,
} from "recharts";
import {
  Eye,
  EyeOff,
  ArrowDownLeft,
  ArrowUpRight,
  Plus,
  ChevronLeft,
  ChevronRight,
  Wallet,
  Landmark,
  Smartphone,
  Banknote,
  TrendingUp,
  SlidersHorizontal,
  ArrowLeftRight,
  RotateCcw,
  MoreHorizontal,
  Pencil,
  Trash2,
} from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import type { Profile, Wallet as WalletType } from "@/types/database";
import { format } from "date-fns";
import { id as localeId } from "date-fns/locale";
import { createClient } from "@/lib/supabase/client";
import WalletModal from "@/components/wallets/WalletModal";
import WalletTransferModal from "@/components/wallets/WalletTransferModal";
import WalletAdjustmentModal from "@/components/wallets/WalletAdjustmentModal";
import WalletResetModal from "@/components/wallets/WalletResetModal";
import ConfirmDialog from "@/components/ui/ConfirmDialog";
import Button from "@/components/ui/Button";
import Chip from "@/components/ui/Chip";
import EmptyState from "@/components/ui/EmptyState";
import MonthPicker from "@/components/ui/MonthPicker";
import CategoryBreakdown from "@/components/dashboard/CategoryBreakdown";
import { useToast } from "@/components/ui/ToastProvider";
import { useTransactionModal } from "@/components/transactions/TransactionModalProvider";
import {
  isNonOperationalTransaction,
  isBalanceResetTransaction,
  isBalanceAdjustmentTransaction,
  isTransferTransaction,
} from "@/lib/utils/transaction";
import { getCategoryEmoji } from "@/lib/utils/category";

interface Props {
  profile: Profile | null;
  wallets: WalletType[];
  currentMonthTxs: any[];
  prevMonthTxs: any[];
  recentTxs: any[];
  yearlyTxs: any[];
  selectedMonth?: string;
}

const MONTHS = ["Jan", "Feb", "Mar", "Apr", "Mei", "Jun", "Jul", "Ags", "Sep", "Okt", "Nov", "Des"];

function getWalletIcon(type: WalletType["type"]) {
  switch (type) {
    case "bank":
      return Landmark;
    case "e_wallet":
      return Smartphone;
    case "cash":
      return Banknote;
    case "investment":
      return TrendingUp;
    default:
      return Wallet;
  }
}

function getWalletTypeLabel(type: WalletType["type"]) {
  const map: Record<string, string> = {
    bank: "Bank",
    e_wallet: "E-Wallet",
    cash: "Tunai",
    investment: "Investasi",
  };
  return map[type] ?? type;
}

/** Pick readable text color (white/ink) for a solid background hex. */
function readableOn(hex?: string | null) {
  const fallback = "#111413";
  const color = hex && /^#([0-9a-f]{6})$/i.test(hex) ? hex : fallback;
  const r = parseInt(color.slice(1, 3), 16);
  const g = parseInt(color.slice(3, 5), 16);
  const b = parseInt(color.slice(5, 7), 16);
  const luminance = (0.299 * r + 0.587 * g + 0.114 * b) / 255;
  return { bg: color, text: luminance > 0.62 ? "#111413" : "#FFFFFF" };
}

export default function DashboardClient({
  profile,
  wallets,
  currentMonthTxs,
  prevMonthTxs,
  recentTxs,
  yearlyTxs,
  selectedMonth,
}: Props) {
  const router = useRouter();
  const supabase = createClient();
  const { showSuccess, showError, setGlobalLoading } = useToast();
  const [balanceVisible, setBalanceVisible] = useState(true);
  const { openTransactionModal, openEditTransactionModal } = useTransactionModal();
  const [txFilter, setTxFilter] = useState<"all" | "income" | "expense">("all");
  const [chartView, setChartView] = useState<"monthly" | "quarterly">("monthly");

  // Modals state
  const [isWalletModalOpen, setIsWalletModalOpen] = useState(false);
  const [editingWallet, setEditingWallet] = useState<WalletType | null>(null);
  const [walletToDelete, setWalletToDelete] = useState<WalletType | null>(null);
  const [isDeletingWallet, setIsDeletingWallet] = useState(false);
  const [isTransferModalOpen, setIsTransferModalOpen] = useState(false);
  const [transferSourceWalletId, setTransferSourceWalletId] = useState("");
  const [isAdjustmentModalOpen, setIsAdjustmentModalOpen] = useState(false);
  const [selectedWalletForAdjustment, setSelectedWalletForAdjustment] = useState<WalletType | null>(null);
  const [isResetModalOpen, setIsResetModalOpen] = useState(false);
  const [resetWalletId, setResetWalletId] = useState("");
  const [openMenuId, setOpenMenuId] = useState<string | null>(null);
  const [txToDelete, setTxToDelete] = useState<any | null>(null);
  const [isDeletingTx, setIsDeletingTx] = useState(false);

  const handleDeleteTxConfirm = async () => {
    if (!txToDelete) return;
    setIsDeletingTx(true);
    setGlobalLoading(true);

    try {
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      const { error } = await (supabase as any)
        .from("transactions")
        .delete()
        .eq("id", txToDelete.id);

      setIsDeletingTx(false);
      setGlobalLoading(false);

      if (!error) {
        showSuccess(
          "Transaksi Dihapus",
          `Catatan "${txToDelete.note || txToDelete.categories?.name || "Transaksi"}" berhasil dihapus dan saldo diperbarui.`
        );
        setTxToDelete(null);
        router.refresh();
      } else {
        showError("Gagal Menghapus Transaksi", error.message || "Silakan coba lagi.");
      }
    } catch (err: unknown) {
      setIsDeletingTx(false);
      setGlobalLoading(false);
      const msg = err instanceof Error ? err.message : "Terjadi kesalahan.";
      showError("Gagal Menghapus", msg);
    }
  };

  const [dateLabel, setDateLabel] = useState("");

  useEffect(() => {
    setDateLabel(format(new Date(), "EEEE, d MMMM yyyy", { locale: localeId }));
  }, []);

  const activeMonthStr = useMemo(() => {
    if (selectedMonth && /^\d{4}-\d{2}$/.test(selectedMonth)) return selectedMonth;
    const now = new Date();
    return `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, "0")}`;
  }, [selectedMonth]);

  const monthYearLabel = useMemo(() => {
    const [y, m] = activeMonthStr.split("-").map(Number);
    return format(new Date(y, m - 1, 1), "MMMM yyyy", { locale: localeId });
  }, [activeMonthStr]);

  const handleMonthChange = (nextStr: string) => {
    setGlobalLoading(true);
    router.push(`/?month=${nextStr}`);
  };

  const handleDeleteWalletConfirm = async () => {
    if (!walletToDelete) return;
    setIsDeletingWallet(true);
    setGlobalLoading(true);

    try {
      let uid = profile?.id;
      if (!uid) {
        const {
          data: { user },
        } = await supabase.auth.getUser();
        if (!user) throw new Error("Sesi login berakhir. Silakan login kembali.");
        uid = user.id;
      }

      // Try hard delete first (succeeds if no transactions reference this wallet)
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      const { error: delError } = await (supabase as any)
        .from("wallets")
        .delete()
        .eq("id", walletToDelete.id)
        .eq("user_id", uid);

      if (delError) {
        // Fallback: archive wallet so historical transactions remain intact
        // eslint-disable-next-line @typescript-eslint/no-explicit-any
        const { error: archiveError } = await (supabase as any)
          .from("wallets")
          .update({ is_active: false })
          .eq("id", walletToDelete.id)
          .eq("user_id", uid);

        if (archiveError) throw new Error(archiveError.message);

        showSuccess(
          "Dompet Dinonaktifkan",
          `Dompet "${walletToDelete.name}" diarsipkan agar riwayat transaksi lama tetap aman.`
        );
      } else {
        showSuccess("Dompet Dihapus", `Dompet "${walletToDelete.name}" berhasil dihapus.`);
      }

      setIsDeletingWallet(false);
      setGlobalLoading(false);
      setWalletToDelete(null);
      router.refresh();
    } catch (err: unknown) {
      setIsDeletingWallet(false);
      setGlobalLoading(false);
      const msg = err instanceof Error ? err.message : "Gagal menghapus dompet.";
      showError("Gagal Menghapus Dompet", msg);
    }
  };

  /* ── Display user name ── */
  const firstName = useMemo(() => {
    const full = profile?.full_name?.trim();
    if (!full || full.length < 2) return "Sobat";
    return full.split(" ")[0];
  }, [profile]);

  /* ── Computed stats (excludes transfers, balance adjustments & resets) ── */
  const totalBalance = wallets.reduce((s, w) => s + (w.balance || 0), 0);

  const { totalIncome, totalExpense } = useMemo(() => {
    const totalIncome = currentMonthTxs
      .filter((t) => t.type === "income" && !isNonOperationalTransaction(t))
      .reduce((s, t) => s + t.amount, 0);
    const totalExpense = currentMonthTxs
      .filter((t) => t.type === "expense" && !isNonOperationalTransaction(t))
      .reduce((s, t) => s + t.amount, 0);
    return { totalIncome, totalExpense };
  }, [currentMonthTxs]);

  const { prevIncome, prevExpense } = useMemo(() => {
    const prevIncome = prevMonthTxs
      .filter((t) => t.type === "income" && !isNonOperationalTransaction(t))
      .reduce((s, t) => s + t.amount, 0);
    const prevExpense = prevMonthTxs
      .filter((t) => t.type === "expense" && !isNonOperationalTransaction(t))
      .reduce((s, t) => s + t.amount, 0);
    return { prevIncome, prevExpense };
  }, [prevMonthTxs]);

  const incomeChange = prevIncome
    ? Math.round(((totalIncome - prevIncome) / prevIncome) * 100)
    : 0;
  const expenseChange = prevExpense
    ? Math.round(((totalExpense - prevExpense) / prevExpense) * 100)
    : 0;

  const cashflow = totalIncome - totalExpense;
  const savingsRatioNum = totalIncome > 0 ? Math.max(0, (cashflow / totalIncome) * 100) : 0;
  const savingsRatio = savingsRatioNum.toFixed(0);

  /* ── Yearly chart data (excludes non-operational transactions) ── */
  const chartData = useMemo(() => {
    if (chartView === "monthly") {
      const monthly: Record<number, { income: number; expense: number }> = {};
      for (let m = 0; m < 12; m++) monthly[m] = { income: 0, expense: 0 };
      yearlyTxs.forEach((t) => {
        if (isNonOperationalTransaction(t)) return;
        const m = new Date(t.transaction_date).getMonth();
        if (t.type === "income") monthly[m].income += t.amount / 1_000_000;
        else monthly[m].expense += t.amount / 1_000_000;
      });
      return MONTHS.map((name, i) => ({
        name,
        Pemasukan: parseFloat(monthly[i].income.toFixed(2)),
        Pengeluaran: parseFloat(monthly[i].expense.toFixed(2)),
      }));
    }
    const quarters = [
      { name: "Q1", income: 0, expense: 0 },
      { name: "Q2", income: 0, expense: 0 },
      { name: "Q3", income: 0, expense: 0 },
      { name: "Q4", income: 0, expense: 0 },
    ];
    yearlyTxs.forEach((t) => {
      if (isNonOperationalTransaction(t)) return;
      const m = new Date(t.transaction_date).getMonth();
      const qIdx = Math.floor(m / 3);
      if (t.type === "income") quarters[qIdx].income += t.amount / 1_000_000;
      else quarters[qIdx].expense += t.amount / 1_000_000;
    });
    return quarters.map((q) => ({
      name: q.name,
      Pemasukan: parseFloat(q.income.toFixed(2)),
      Pengeluaran: parseFloat(q.expense.toFixed(2)),
    }));
  }, [yearlyTxs, chartView]);

  /* ── Filtered recent transactions ── */
  const filteredTxs = useMemo(() => {
    if (txFilter === "all") return recentTxs;
    return recentTxs.filter((t) => t.type === txFilter);
  }, [recentTxs, txFilter]);

  const mask = (value: string) => (balanceVisible ? value : "Rp ••••••");

  const openTransfer = (sourceId: string) => {
    setTransferSourceWalletId(sourceId);
    setIsTransferModalOpen(true);
  };

  return (
    <div className="space-y-6 sm:space-y-8 animate-rise-in">
      {/* ── Header ── */}
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div className="min-w-0">
          <p className="text-xs sm:text-sm font-medium text-muted capitalize">
            {dateLabel || "\u00A0"}
          </p>
          <h1 className="text-3xl sm:text-4xl font-extrabold text-ink font-display tracking-tight mt-1 truncate">
            Halo, {firstName}
          </h1>
        </div>
        <div className="flex items-center justify-between sm:justify-end gap-2 flex-shrink-0">
          {/* Month Picker Popover */}
          <MonthPicker
            value={activeMonthStr}
            onChange={handleMonthChange}
            showStepArrows
            align="right"
          />

          <Button onClick={() => openTransactionModal()} size="md" className="md:hidden">
            <Plus className="w-4 h-4 stroke-[2.5]" />
            Catat
          </Button>
        </div>
      </div>

      {/* ── Hero: Balance + Cashflow ── */}
      <div className="grid grid-cols-1 lg:grid-cols-5 gap-4 sm:gap-5">
        {/* Balance (ink) */}
        <section
          aria-label="Total saldo"
          className="lg:col-span-3 rounded-[2rem] bg-ink text-white p-6 sm:p-8 flex flex-col justify-between min-h-[280px]"
        >
          <div className="flex items-start justify-between">
            <div>
              <p className="text-sm font-medium text-white/60">Total saldo kamu</p>
              <p className="text-xs text-white/40 mt-0.5">
                dari {wallets.length} dompet aktif
              </p>
            </div>
            <button
              type="button"
              onClick={() => setBalanceVisible(!balanceVisible)}
              className="w-10 h-10 rounded-full bg-white/10 hover:bg-white/20 flex items-center justify-center transition-colors cursor-pointer"
              aria-label={balanceVisible ? "Sembunyikan saldo" : "Tampilkan saldo"}
            >
              {balanceVisible ? <Eye className="w-4 h-4" /> : <EyeOff className="w-4 h-4" />}
            </button>
          </div>

          <p className="text-4xl sm:text-5xl lg:text-6xl font-extrabold font-display tracking-tight tabular-nums my-6 break-words">
            {mask(formatRupiah(totalBalance))}
          </p>

          <div className="grid grid-cols-2 gap-3">
            <div className="rounded-3xl bg-white/10 p-4">
              <div className="flex items-center gap-2 text-xs font-bold text-lime">
                <span className="w-6 h-6 rounded-full bg-lime text-ink flex items-center justify-center">
                  <ArrowDownLeft className="w-3.5 h-3.5" />
                </span>
                Pemasukan
              </div>
              <p className="text-lg sm:text-xl font-extrabold font-display tabular-nums mt-2 break-words">
                {mask(formatRupiah(totalIncome))}
              </p>
              {incomeChange !== 0 && (
                <p className="text-[11px] text-white/50 mt-0.5">
                  {incomeChange > 0 ? "▲" : "▼"} {Math.abs(incomeChange)}% dari bulan lalu
                </p>
              )}
            </div>
            <div className="rounded-3xl bg-white/10 p-4">
              <div className="flex items-center gap-2 text-xs font-bold text-white/80">
                <span className="w-6 h-6 rounded-full bg-loss text-white flex items-center justify-center">
                  <ArrowUpRight className="w-3.5 h-3.5" />
                </span>
                Pengeluaran
              </div>
              <p className="text-lg sm:text-xl font-extrabold font-display tabular-nums mt-2 break-words">
                {mask(formatRupiah(totalExpense))}
              </p>
              {expenseChange !== 0 && (
                <p className="text-[11px] text-white/50 mt-0.5">
                  {expenseChange > 0 ? "▲" : "▼"} {Math.abs(expenseChange)}% dari bulan lalu
                </p>
              )}
            </div>
          </div>
        </section>

        {/* Cashflow (lime) */}
        <section
          aria-label="Arus kas periode ini"
          className="lg:col-span-2 rounded-[2rem] bg-lime text-ink p-6 sm:p-8 flex flex-col justify-between"
        >
          <div>
            <p className="text-sm font-bold text-ink/70 capitalize">
              Arus kas · {monthYearLabel}
            </p>
            <p className="text-3xl sm:text-4xl font-extrabold font-display tracking-tight tabular-nums mt-2 break-words">
              {mask(`${cashflow >= 0 ? "+" : "-"}${formatRupiah(Math.abs(cashflow))}`)}
            </p>
            <p className="text-sm text-ink/70 mt-1">
              {cashflow >= 0
                ? "Pemasukan masih lebih besar dari pengeluaran 👍"
                : "Pengeluaran lebih besar dari pemasukan, yuk dikurangi"}
            </p>
          </div>

          <div className="mt-8">
            <div className="flex items-center justify-between text-sm font-bold">
              <span>Rasio tabungan</span>
              <span className="tabular-nums">{savingsRatio}%</span>
            </div>
            <div
              className="mt-2 h-3 rounded-full bg-ink/10 overflow-hidden"
              role="progressbar"
              aria-valuenow={Math.round(savingsRatioNum)}
              aria-valuemin={0}
              aria-valuemax={100}
              aria-label="Rasio tabungan bulan ini"
            >
              <div
                className="h-full bg-ink rounded-full transition-all duration-500"
                style={{ width: `${Math.min(savingsRatioNum, 100)}%` }}
              />
            </div>
            <p className="text-xs text-ink/60 mt-2">Target sehat: minimal 20% dari pemasukan</p>
          </div>
        </section>
      </div>

      {/* ── Wallets ── */}
      <section aria-label="Dompet saya">
        <div className="flex items-center justify-between gap-3 mb-4">
          <h2 className="text-xl sm:text-2xl font-extrabold text-ink font-display tracking-tight">
            Dompet saya
          </h2>
          <div className="flex items-center gap-2">
            {wallets.length >= 2 && (
              <Button
                variant="outline"
                size="sm"
                onClick={() => openTransfer(wallets[0]?.id || "")}
              >
                <ArrowLeftRight className="w-3.5 h-3.5" />
                Transfer
              </Button>
            )}
            <Button
              variant="dark"
              size="sm"
              onClick={() => {
                setEditingWallet(null);
                setIsWalletModalOpen(true);
              }}
            >
              <Plus className="w-3.5 h-3.5" />
              Tambah
            </Button>
          </div>
        </div>

        {wallets.length === 0 ? (
          <div className="rounded-3xl bg-white border border-line">
            <EmptyState
              emoji="👛"
              title="Belum ada dompet"
              description="Tambahkan rekening bank, e-wallet, atau uang tunai untuk mulai mencatat."
              action={
                <Button variant="dark" onClick={() => setIsWalletModalOpen(true)}>
                  <Plus className="w-4 h-4" />
                  Tambah dompet pertama
                </Button>
              }
            />
          </div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
            {wallets.map((wallet) => {
              const IconComp = getWalletIcon(wallet.type);
              const { bg, text } = readableOn(wallet.color);
              const menuOpen = openMenuId === wallet.id;
              return (
                <article
                  key={wallet.id}
                  className="relative rounded-[1.75rem] p-5 min-h-[170px] flex flex-col justify-between"
                  style={{ backgroundColor: bg, color: text }}
                >
                  <div className="flex items-start justify-between">
                    <div className="flex items-center gap-2.5 min-w-0">
                      <span
                        className="w-10 h-10 rounded-full flex items-center justify-center flex-shrink-0"
                        style={{ backgroundColor: "rgba(255,255,255,0.18)" }}
                      >
                        <IconComp className="w-5 h-5" />
                      </span>
                      <div className="min-w-0">
                        <p className="font-bold font-display text-base truncate">{wallet.name}</p>
                        <p className="text-xs opacity-70">{getWalletTypeLabel(wallet.type)}</p>
                      </div>
                    </div>

                    <div className="relative">
                      <button
                        type="button"
                        onClick={() => setOpenMenuId(menuOpen ? null : wallet.id)}
                        className="w-9 h-9 rounded-full flex items-center justify-center hover:bg-white/20 transition-colors cursor-pointer"
                        aria-label={`Aksi untuk ${wallet.name}`}
                        aria-expanded={menuOpen}
                      >
                        <MoreHorizontal className="w-5 h-5" />
                      </button>

                      {menuOpen && (
                        <>
                          <div className="fixed inset-0 z-30" onClick={() => setOpenMenuId(null)} />
                          <div className="absolute right-0 top-10 z-40 w-52 bg-white text-ink border border-line rounded-3xl shadow-xl p-1.5 animate-in fade-in zoom-in-95 duration-150">
                            <button
                              type="button"
                              onClick={() => {
                                setOpenMenuId(null);
                                setEditingWallet(wallet);
                                setIsWalletModalOpen(true);
                              }}
                              className="w-full flex items-center gap-2.5 px-3 py-2.5 rounded-2xl text-sm font-bold hover:bg-neutral-soft text-left cursor-pointer"
                            >
                              <Pencil className="w-4 h-4 text-muted" />
                              Edit dompet
                            </button>
                            {wallets.length >= 2 && (
                              <button
                                type="button"
                                onClick={() => {
                                  setOpenMenuId(null);
                                  openTransfer(wallet.id);
                                }}
                                className="w-full flex items-center gap-2.5 px-3 py-2.5 rounded-2xl text-sm font-bold hover:bg-neutral-soft text-left cursor-pointer"
                              >
                                <ArrowLeftRight className="w-4 h-4 text-move" />
                                Transfer saldo
                              </button>
                            )}
                            <button
                              type="button"
                              onClick={() => {
                                setOpenMenuId(null);
                                setSelectedWalletForAdjustment(wallet);
                                setIsAdjustmentModalOpen(true);
                              }}
                              className="w-full flex items-center gap-2.5 px-3 py-2.5 rounded-2xl text-sm font-bold hover:bg-neutral-soft text-left cursor-pointer"
                            >
                              <SlidersHorizontal className="w-4 h-4 text-muted" />
                              Koreksi saldo
                            </button>
                            <button
                              type="button"
                              disabled={(wallet.balance || 0) === 0}
                              onClick={() => {
                                setOpenMenuId(null);
                                setResetWalletId(wallet.id);
                                setIsResetModalOpen(true);
                              }}
                              className="w-full flex items-center gap-2.5 px-3 py-2.5 rounded-2xl text-sm font-bold text-ink hover:bg-neutral-soft text-left disabled:opacity-40 disabled:pointer-events-none cursor-pointer"
                            >
                              <RotateCcw className="w-4 h-4 text-muted" />
                              Reset saldo
                            </button>
                            <div className="my-1 border-t border-line" />
                            <button
                              type="button"
                              onClick={() => {
                                setOpenMenuId(null);
                                setWalletToDelete(wallet);
                              }}
                              className="w-full flex items-center gap-2.5 px-3 py-2.5 rounded-2xl text-sm font-bold text-loss hover:bg-loss-soft text-left cursor-pointer"
                            >
                              <Trash2 className="w-4 h-4" />
                              Hapus dompet
                            </button>
                          </div>
                        </>
                      )}
                    </div>
                  </div>

                  <div className="mt-6">
                    <p className="text-xs opacity-70">Saldo</p>
                    <p className="text-2xl font-extrabold font-display tabular-nums tracking-tight break-words">
                      {mask(formatRupiah(wallet.balance))}
                    </p>
                  </div>
                </article>
              );
            })}
          </div>
        )}
      </section>

      {/* ── Monthly Category Breakdown (Expense & Income) ── */}
      <CategoryBreakdown
        transactions={currentMonthTxs}
        balanceVisible={balanceVisible}
        selectedMonth={activeMonthStr}
      />

      {/* ── Chart ── */}
      <section
        aria-label="Grafik arus kas"
        className="rounded-[2rem] bg-white border border-line p-5 sm:p-7"
      >
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
          <div>
            <h2 className="text-xl font-extrabold text-ink font-display tracking-tight">
              Arus kas tahun ini
            </h2>
            <p className="text-sm text-muted mt-0.5">Dalam jutaan rupiah</p>
          </div>
          <div className="flex items-center gap-2">
            <Chip active={chartView === "monthly"} onClick={() => setChartView("monthly")}>
              Per bulan
            </Chip>
            <Chip active={chartView === "quarterly"} onClick={() => setChartView("quarterly")}>
              Kuartal
            </Chip>
          </div>
        </div>

        <div className="mt-5 w-full">
          <ResponsiveContainer width="100%" height={240}>
            <BarChart data={chartData} barGap={4} margin={{ top: 8, right: 4, left: -18, bottom: 0 }}>
              <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#ECE8E0" />
              <XAxis
                dataKey="name"
                tick={{ fontSize: 12, fill: "#6B7068" }}
                axisLine={false}
                tickLine={false}
              />
              <YAxis
                tick={{ fontSize: 12, fill: "#6B7068" }}
                axisLine={false}
                tickLine={false}
                width={40}
              />
              <Tooltip
                cursor={{ fill: "#F0EEE8" }}
                contentStyle={{
                  borderRadius: 16,
                  border: "1px solid #ECE8E0",
                  fontSize: 12,
                  boxShadow: "none",
                }}
                formatter={(v) => [`${v} juta`, ""]}
              />
              <Bar dataKey="Pemasukan" fill="#111413" radius={[8, 8, 0, 0]} maxBarSize={22} />
              <Bar dataKey="Pengeluaran" fill="#D9442F" radius={[8, 8, 0, 0]} maxBarSize={22} />
            </BarChart>
          </ResponsiveContainer>

          <div className="flex items-center justify-center gap-6 mt-3 text-xs font-bold text-muted">
            <span className="flex items-center gap-2">
              <span className="w-3 h-3 rounded-full bg-ink" /> Pemasukan
            </span>
            <span className="flex items-center gap-2">
              <span className="w-3 h-3 rounded-full bg-loss" /> Pengeluaran
            </span>
          </div>
        </div>
      </section>

      {/* ── Recent transactions ── */}
      <section aria-label="Transaksi terakhir">
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 mb-4">
          <h2 className="text-xl sm:text-2xl font-extrabold text-ink font-display tracking-tight">
            Transaksi terakhir
          </h2>
          <div className="flex items-center gap-2">
            <Chip active={txFilter === "all"} onClick={() => setTxFilter("all")}>
              Semua
            </Chip>
            <Chip active={txFilter === "income"} onClick={() => setTxFilter("income")}>
              Masuk
            </Chip>
            <Chip active={txFilter === "expense"} onClick={() => setTxFilter("expense")}>
              Keluar
            </Chip>
          </div>
        </div>

        <div className="rounded-[2rem] bg-white border border-line overflow-hidden">
          {filteredTxs.length === 0 ? (
            <EmptyState
              emoji="🧾"
              title="Belum ada transaksi"
              description="Yuk catat transaksi pertamamu, nanti muncul di sini."
              action={
                <Button onClick={() => openTransactionModal()}>
                  <Plus className="w-4 h-4 stroke-[2.5]" />
                  Catat transaksi
                </Button>
              }
            />
          ) : (
            <ul className="divide-y divide-line">
              {filteredTxs.map((tx) => {
                const isTransfer = isTransferTransaction(tx);
                const isReset = isBalanceResetTransaction(tx);
                const isAdjustment = isBalanceAdjustmentTransaction(tx) && !isReset;
                const neutral = isReset || isAdjustment;
                const emoji = getCategoryEmoji(tx.categories?.name, tx.categories?.icon);
                const label = isTransfer
                  ? "Transfer"
                  : isReset
                  ? "Reset saldo"
                  : isAdjustment
                  ? "Koreksi saldo"
                  : null;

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
                  <li key={tx.id} className="flex items-center gap-3.5 px-4 sm:px-6 py-4">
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
                        {label ? `${label} · ` : `${tx.categories?.name ?? ""} · `}
                        {tx.wallets?.name} ·{" "}
                        {format(new Date(tx.transaction_date), "d MMM", { locale: localeId })}
                      </p>
                    </div>

                    <p
                      className={`text-sm sm:text-base font-extrabold font-display tabular-nums flex-shrink-0 ${amountClass}`}
                    >
                      {tx.type === "income" ? "+" : "-"}
                      {formatRupiah(tx.amount)}
                    </p>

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
          )}

          <Link
            href="/transactions"
            className="flex items-center justify-center gap-1.5 h-14 border-t border-line text-sm font-bold text-ink hover:bg-neutral-soft transition-colors"
          >
            Lihat semua riwayat <ChevronRight className="w-4 h-4" />
          </Link>
        </div>
      </section>

      {/* ── Modals ── */}
      <WalletModal
        isOpen={isWalletModalOpen}
        onClose={() => {
          setIsWalletModalOpen(false);
          setEditingWallet(null);
        }}
        userId={profile?.id}
        editingWallet={editingWallet}
      />

      <ConfirmDialog
        isOpen={Boolean(walletToDelete)}
        title={`Hapus Dompet ${walletToDelete?.name || ""}?`}
        description={
          walletToDelete
            ? `Dompet "${walletToDelete.name}" (saldo saat ini ${formatRupiah(
                walletToDelete.balance || 0
              )}) akan dihapus dari daftar dompet aktif. Jika dompet ini sudah memiliki riwayat transaksi, dompet akan diarsipkan otomatis agar catatan lama tetap tersimpan aman.`
            : ""
        }
        confirmText="Ya, Hapus Dompet"
        cancelText="Batal"
        variant="destructive"
        iconType="trash"
        loading={isDeletingWallet}
        onConfirm={handleDeleteWalletConfirm}
        onClose={() => setWalletToDelete(null)}
      />

      <WalletTransferModal
        isOpen={isTransferModalOpen}
        onClose={() => setIsTransferModalOpen(false)}
        wallets={wallets}
        defaultSourceWalletId={transferSourceWalletId}
        userId={profile?.id}
      />

      <WalletAdjustmentModal
        isOpen={isAdjustmentModalOpen}
        onClose={() => {
          setIsAdjustmentModalOpen(false);
          setSelectedWalletForAdjustment(null);
        }}
        wallet={selectedWalletForAdjustment}
        userId={profile?.id}
      />

      <WalletResetModal
        isOpen={isResetModalOpen}
        onClose={() => setIsResetModalOpen(false)}
        wallets={wallets}
        defaultWalletId={resetWalletId}
        userId={profile?.id}
      />

      <ConfirmDialog
        isOpen={Boolean(txToDelete)}
        title="Hapus Catatan Transaksi?"
        description={
          txToDelete
            ? `Apakah Anda yakin ingin menghapus catatan "${
                txToDelete.note || txToDelete.categories?.name || "Transaksi"
              }" sebesar ${formatRupiah(txToDelete.amount)}? Saldo dompet "${
                txToDelete.wallets?.name || ""
              }" akan disesuaikan otomatis dan tindakan ini tidak dapat dibatalkan.`
            : ""
        }
        confirmText="Hapus Transaksi"
        cancelText="Batal"
        variant="destructive"
        iconType="trash"
        loading={isDeletingTx}
        onConfirm={handleDeleteTxConfirm}
        onClose={() => setTxToDelete(null)}
      />
    </div>
  );
}
