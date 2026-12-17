// components/wallets/WalletModal.tsx
"use client";

import { useState, useEffect } from "react";
import { useRouter } from "next/navigation";
import {
  X,
  Check,
  Landmark,
  Smartphone,
  Banknote,
  TrendingUp,
  AlertCircle,
} from "lucide-react";
import { createClient } from "@/lib/supabase/client";
import type { Wallet as WalletType } from "@/types/database";
import ProgressBar from "@/components/ui/ProgressBar";
import { useToast } from "@/components/ui/ToastProvider";
import { formatRupiah } from "@/lib/utils/currency";

interface WalletModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSuccess?: (newWallet: WalletType) => void;
  userId?: string;
  editingWallet?: WalletType | null;
}

const WALLET_TYPES = [
  { id: "bank", label: "Bank", icon: Landmark, desc: "BCA, Mandiri, BRI" },
  { id: "e_wallet", label: "E-Wallet", icon: Smartphone, desc: "GoPay, OVO, Dana" },
  { id: "cash", label: "Tunai", icon: Banknote, desc: "Uang Fisik" },
  { id: "investment", label: "Investasi", icon: TrendingUp, desc: "Bibit, Ajaib, Saham" },
] as const;

const QUICK_TEMPLATES = [
  { name: "BCA", type: "bank" as const, color: "#0060af", icon: "landmark" },
  { name: "Mandiri", type: "bank" as const, color: "#002d62", icon: "landmark" },
  { name: "BRI", type: "bank" as const, color: "#00529c", icon: "landmark" },
  { name: "BNI", type: "bank" as const, color: "#e05a10", icon: "landmark" },
  { name: "Jago", type: "bank" as const, color: "#f59e0b", icon: "landmark" },
  { name: "GoPay", type: "e_wallet" as const, color: "#00a5cf", icon: "smartphone" },
  { name: "OVO", type: "e_wallet" as const, color: "#4c2a86", icon: "smartphone" },
  { name: "DANA", type: "e_wallet" as const, color: "#118eea", icon: "smartphone" },
  { name: "ShopeePay", type: "e_wallet" as const, color: "#ee4d2d", icon: "smartphone" },
  { name: "Tunai", type: "cash" as const, color: "#111413", icon: "banknote" },
];

const PRESET_COLORS = [
  { hex: "#111413", label: "Hitam Pekat" },
  { hex: "#0060af", label: "Biru BCA" },
  { hex: "#002d62", label: "Navy Mandiri" },
  { hex: "#118eea", label: "Biru Dana" },
  { hex: "#4c2a86", label: "Ungu OVO" },
  { hex: "#ee4d2d", label: "Oranye Shopee" },
  { hex: "#15803D", label: "Hijau" },
  { hex: "#f59e0b", label: "Amber" },
  { hex: "#db2777", label: "Magenta" },
];

function readableOn(hex?: string | null) {
  const fallback = "#111413";
  const color = hex && /^#([0-9a-f]{6})$/i.test(hex) ? hex : fallback;
  const r = parseInt(color.slice(1, 3), 16);
  const g = parseInt(color.slice(3, 5), 16);
  const b = parseInt(color.slice(5, 7), 16);
  const luminance = (0.299 * r + 0.587 * g + 0.114 * b) / 255;
  return { bg: color, text: luminance > 0.62 ? "#111413" : "#FFFFFF" };
}

export default function WalletModal({
  isOpen,
  onClose,
  onSuccess,
  userId,
  editingWallet = null,
}: WalletModalProps) {
  const router = useRouter();
  const supabase = createClient();
  const { showSuccess, showError, setGlobalLoading } = useToast();

  const [name, setName] = useState("");
  const [type, setType] = useState<"bank" | "e_wallet" | "cash" | "investment">("bank");
  const [rawBalance, setRawBalance] = useState("");
  const [color, setColor] = useState("#111413");
  const [icon, setIcon] = useState("landmark");
  const [loading, setLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState("");

  useEffect(() => {
    if (isOpen) {
      if (editingWallet) {
        setName(editingWallet.name);
        setType(editingWallet.type);
        setRawBalance(Math.round(editingWallet.balance || 0).toString());
        setColor(editingWallet.color || "#111413");
        setIcon(editingWallet.icon || "landmark");
      } else {
        setName("");
        setType("bank");
        setRawBalance("");
        setColor("#111413");
        setIcon("landmark");
      }
      setErrorMsg("");
    }
  }, [isOpen, editingWallet]);

  useEffect(() => {
    if (!isOpen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape" && !loading) onClose();
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [isOpen, loading, onClose]);

  if (!isOpen) return null;

  const handleBalanceChange = (val: string) => {
    const numeric = val.replace(/\D/g, "");
    setRawBalance(numeric);
  };

  const handleApplyTemplate = (tpl: (typeof QUICK_TEMPLATES)[number]) => {
    setName(tpl.name);
    setType(tpl.type);
    setColor(tpl.color);
    setIcon(tpl.icon);
    setErrorMsg("");
  };

  const balanceNumber = rawBalance ? parseInt(rawBalance, 10) : 0;
  const PreviewIcon = WALLET_TYPES.find((t) => t.id === type)?.icon || Landmark;
  const previewTypeLabel = WALLET_TYPES.find((t) => t.id === type)?.label || "Bank";
  const { bg: cardBg, text: cardText } = readableOn(color);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim()) {
      setErrorMsg("Nama dompet atau rekening wajib diisi.");
      return;
    }

    setLoading(true);
    setGlobalLoading(true);
    setErrorMsg("");

    try {
      let uid = userId;
      if (!uid) {
        const {
          data: { user },
        } = await supabase.auth.getUser();
        if (!user) {
          setErrorMsg("Sesi login berakhir. Silakan login kembali.");
          setLoading(false);
          setGlobalLoading(false);
          return;
        }
        uid = user.id;
      }

      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      const { data, error } = editingWallet
        ? await (supabase as any)
            .from("wallets")
            .update({
              name: name.trim(),
              type,
              color,
              icon,
            })
            .eq("id", editingWallet.id)
            .eq("user_id", uid)
            .select()
            .single()
        : await (supabase as any)
            .from("wallets")
            .insert({
              user_id: uid,
              name: name.trim(),
              type,
              balance: balanceNumber,
              color,
              icon,
              is_active: true,
            })
            .select()
            .single();

      if (error) {
        setErrorMsg(
          error.message || (editingWallet ? "Gagal memperbarui dompet." : "Gagal menambahkan dompet.")
        );
        showError(
          editingWallet ? "Gagal Memperbarui Dompet" : "Gagal Menambahkan Dompet",
          error.message || "Silakan coba lagi."
        );
        setLoading(false);
        setGlobalLoading(false);
        return;
      }

      showSuccess(
        editingWallet ? "Dompet Diperbarui!" : "Dompet Berhasil Ditambahkan!",
        editingWallet
          ? `Perubahan pada dompet ${name.trim()} telah disimpan.`
          : `Dompet ${name.trim()} siap digunakan.`
      );

      setName("");
      setType("bank");
      setRawBalance("");
      setColor("#111413");
      setIcon("landmark");
      setLoading(false);
      setGlobalLoading(false);

      if (onSuccess && data) {
        onSuccess(data);
      }

      router.refresh();
      onClose();
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : "Terjadi kesalahan saat menyimpan.";
      setErrorMsg(msg);
      showError("Gagal Menyimpan", msg);
      setLoading(false);
      setGlobalLoading(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-end sm:items-center justify-center p-0 sm:p-4 bg-black/60 backdrop-blur-xs animate-in fade-in duration-150"
      onClick={loading ? undefined : onClose}
      role="dialog"
      aria-modal="true"
      aria-label="Tambah dompet baru"
    >
      <div
        className="w-full sm:w-[540px] sm:max-w-[94vw] bg-canvas rounded-t-[2rem] sm:rounded-[2rem] border border-line shadow-2xl max-h-[92vh] sm:max-h-[88vh] flex flex-col overflow-hidden animate-in slide-in-from-bottom-4 duration-200"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Mobile drag handle */}
        <div className="sm:hidden flex justify-center pt-2.5 pb-1 flex-shrink-0 bg-white">
          <div className="w-10 h-1 rounded-full bg-line-strong" />
        </div>

        <ProgressBar loading={loading} height="h-1" />

        {/* Header */}
        <div className="flex items-center justify-between px-5 py-3.5 sm:px-6 sm:py-4 bg-white border-b border-line flex-shrink-0">
          <div>
            <h3 className="text-lg sm:text-xl font-extrabold text-ink font-display tracking-tight">
              {editingWallet ? "Edit dompet" : "Tambah dompet"}
            </h3>
            <p className="text-xs text-muted">
              {editingWallet
                ? "Ubah nama, jenis akun, atau warna kartu dompetmu."
                : "Simpan rekening bank, e-wallet, atau uang tunai kamu."}
            </p>
          </div>
          {!loading && (
            <button
              type="button"
              onClick={onClose}
              className="w-9 h-9 rounded-full bg-neutral-soft hover:bg-line flex items-center justify-center text-ink transition-colors cursor-pointer"
              aria-label="Tutup modal"
            >
              <X className="w-4 h-4" />
            </button>
          )}
        </div>

        {/* Scrollable Form Body */}
        <form
          id="wallet-modal-form"
          onSubmit={handleSubmit}
          className="flex-1 overflow-y-auto p-5 sm:p-6 space-y-5"
        >
          {errorMsg && (
            <div className="p-3.5 rounded-2xl bg-loss-soft text-loss text-xs font-bold flex items-start gap-2">
              <AlertCircle className="w-4 h-4 flex-shrink-0 mt-0.5" />
              <span>{errorMsg}</span>
            </div>
          )}

          {/* Live Bank-Card Preview */}
          <div
            className="rounded-[1.75rem] p-5 flex flex-col justify-between min-h-[140px] transition-colors"
            style={{ backgroundColor: cardBg, color: cardText }}
          >
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2.5 min-w-0">
                <span
                  className="w-10 h-10 rounded-full flex items-center justify-center flex-shrink-0"
                  style={{ backgroundColor: "rgba(255,255,255,0.18)" }}
                >
                  <PreviewIcon className="w-5 h-5" />
                </span>
                <div className="min-w-0">
                  <p className="font-bold font-display text-base truncate">
                    {name.trim() || "Nama dompet kamu"}
                  </p>
                  <p className="text-xs opacity-70">{previewTypeLabel}</p>
                </div>
              </div>
              <span className="text-[11px] font-bold opacity-60 uppercase tracking-wider">
                Pratinjau
              </span>
            </div>

            <div className="mt-4">
              <p className="text-xs opacity-70">{editingWallet ? "Saldo saat ini" : "Saldo awal"}</p>
              <p className="text-2xl font-extrabold font-display tabular-nums tracking-tight">
                {formatRupiah(editingWallet ? editingWallet.balance || 0 : balanceNumber)}
              </p>
            </div>
          </div>

          {/* Quick Templates */}
          <div>
            <label className="text-xs font-bold text-muted uppercase tracking-wider block mb-2 px-1">
              Pilih cepat
            </label>
            <div className="flex items-center gap-2 overflow-x-auto no-scrollbar pb-1">
              {QUICK_TEMPLATES.map((tpl) => {
                const active = name.toLowerCase() === tpl.name.toLowerCase();
                return (
                  <button
                    key={tpl.name}
                    type="button"
                    onClick={() => handleApplyTemplate(tpl)}
                    className={`h-9 px-3.5 rounded-full text-xs font-bold whitespace-nowrap transition-all cursor-pointer active:scale-95 ${
                      active
                        ? "bg-ink text-white"
                        : "bg-white text-ink border border-line hover:border-line-strong"
                    }`}
                  >
                    {tpl.name}
                  </button>
                );
              })}
            </div>
          </div>

          {/* Wallet Name & Balance */}
          <div className="rounded-3xl bg-white border border-line p-4 sm:p-5 space-y-4">
            <div>
              <label className="text-xs font-bold text-muted uppercase tracking-wider block mb-1.5">
                Nama dompet <span className="text-loss">*</span>
              </label>
              <input
                type="text"
                value={name}
                onChange={(e) => {
                  setName(e.target.value);
                  setErrorMsg("");
                }}
                placeholder="Contoh: BCA Tabungan, GoPay, Dompet"
                className="w-full h-11 px-4 rounded-2xl border border-line bg-canvas focus:bg-white text-sm font-medium text-ink placeholder:text-subtle focus:border-ink focus:outline-none"
                autoFocus
              />
            </div>

            {!editingWallet && (
              <div>
                <label className="text-xs font-bold text-muted uppercase tracking-wider block mb-1.5">
                  Saldo awal
                </label>
                <div className="relative flex items-center">
                  <span className="absolute left-4 text-base font-extrabold text-subtle font-display">
                    Rp
                  </span>
                  <input
                    type="text"
                    inputMode="numeric"
                    value={rawBalance ? parseInt(rawBalance, 10).toLocaleString("id-ID") : ""}
                    onChange={(e) => handleBalanceChange(e.target.value)}
                    placeholder="0"
                    className="w-full h-12 pl-12 pr-4 rounded-2xl border border-line bg-canvas focus:bg-white text-lg font-extrabold tabular-nums text-ink font-display focus:border-ink focus:outline-none"
                  />
                </div>
                <p className="text-[11px] text-muted mt-1.5">
                  Bisa dimulai dari Rp 0 atau isi saldo yang ada sekarang.
                </p>
              </div>
            )}
          </div>

          {/* Account Type Selector */}
          <div className="space-y-2">
            <label className="text-xs font-bold text-muted uppercase tracking-wider block px-1">
              Jenis akun
            </label>
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
              {WALLET_TYPES.map((t) => {
                const IconComp = t.icon;
                const isSelected = type === t.id;
                return (
                  <button
                    key={t.id}
                    type="button"
                    onClick={() => {
                      setType(t.id);
                      if (t.id === "bank") setIcon("landmark");
                      else if (t.id === "e_wallet") setIcon("smartphone");
                      else if (t.id === "cash") setIcon("banknote");
                      else setIcon("trending-up");
                    }}
                    className={`flex flex-col items-start p-3 rounded-2xl border text-left transition-all cursor-pointer ${
                      isSelected
                        ? "border-ink bg-ink text-white"
                        : "border-line bg-white text-ink hover:border-line-strong"
                    }`}
                  >
                    <span
                      className={`w-8 h-8 rounded-full flex items-center justify-center mb-2 ${
                        isSelected ? "bg-lime text-ink" : "bg-neutral-soft text-ink"
                      }`}
                    >
                      <IconComp className="w-4 h-4" />
                    </span>
                    <p className="text-xs font-bold leading-tight">{t.label}</p>
                    <p
                      className={`text-[10px] mt-0.5 truncate w-full ${
                        isSelected ? "text-white/65" : "text-muted"
                      }`}
                    >
                      {t.desc}
                    </p>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Color Palette */}
          <div className="space-y-2">
            <label className="text-xs font-bold text-muted uppercase tracking-wider block px-1">
              Warna kartu
            </label>
            <div className="flex items-center gap-2.5 flex-wrap px-1">
              {PRESET_COLORS.map((c) => {
                const selected = color === c.hex;
                return (
                  <button
                    key={c.hex}
                    type="button"
                    onClick={() => setColor(c.hex)}
                    title={c.label}
                    aria-label={c.label}
                    className={`w-8 h-8 rounded-full flex items-center justify-center transition-transform hover:scale-110 cursor-pointer ${
                      selected ? "ring-2 ring-offset-2 ring-ink" : ""
                    }`}
                    style={{ backgroundColor: c.hex }}
                  >
                    {selected && <Check className="w-4 h-4 text-white stroke-[3]" />}
                  </button>
                );
              })}
            </div>
          </div>
        </form>

        {/* Sticky Footer */}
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
            form="wallet-modal-form"
            disabled={loading}
            className="flex-1 h-12 rounded-full bg-lime hover:bg-lime-hover text-ink text-sm font-extrabold transition-all active:scale-[0.98] disabled:opacity-50 cursor-pointer flex items-center justify-center gap-2"
          >
            {loading ? "Menyimpan..." : editingWallet ? "Simpan perubahan" : "Simpan dompet"}
          </button>
        </div>
      </div>
    </div>
  );
}
