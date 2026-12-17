// components/categories/CategoryModal.tsx
"use client";

import { useState, useEffect } from "react";
import { useRouter } from "next/navigation";
import { X, Check, AlertCircle } from "lucide-react";
import { createClient } from "@/lib/supabase/client";
import type { Category } from "@/types/database";
import ProgressBar from "@/components/ui/ProgressBar";
import { useToast } from "@/components/ui/ToastProvider";
import { CATEGORY_ICON_PRESETS, getCategoryEmoji } from "@/lib/utils/category";

interface CategoryModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSuccess?: (newCategory: Category) => void;
  userId?: string;
  defaultType?: "income" | "expense";
}

const CATEGORY_COLORS = [
  "#111413",
  "#15803D",
  "#D9442F",
  "#2563EB",
  "#F59E0B",
  "#8B5CF6",
  "#EC4899",
  "#14B8A6",
  "#EA580C",
  "#64748B",
];

export default function CategoryModal({
  isOpen,
  onClose,
  onSuccess,
  userId,
  defaultType = "expense",
}: CategoryModalProps) {
  const router = useRouter();
  const supabase = createClient();
  const { showSuccess, showError, setGlobalLoading } = useToast();

  const [name, setName] = useState("");
  const [type, setType] = useState<"income" | "expense" | "both">(defaultType);
  const [selectedIcon, setSelectedIcon] = useState<string>("");
  const [hasManualIcon, setHasManualIcon] = useState(false);
  const [color, setColor] = useState("#111413");
  const [loading, setLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState("");

  useEffect(() => {
    if (isOpen) {
      setName("");
      setType(defaultType);
      setSelectedIcon(defaultType === "income" ? "💰" : "🛍️");
      setHasManualIcon(false);
      setColor("#111413");
      setErrorMsg("");
    }
  }, [isOpen, defaultType]);

  useEffect(() => {
    if (!isOpen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape" && !loading) onClose();
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [isOpen, loading, onClose]);

  if (!isOpen) return null;

  const autoMatched = getCategoryEmoji(name);
  const activeEmoji = hasManualIcon
    ? selectedIcon
    : autoMatched ?? (selectedIcon || (defaultType === "income" ? "💰" : "🛍️"));

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim()) {
      setErrorMsg("Nama kategori wajib diisi.");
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

      const newCategory = {
        user_id: uid,
        name: name.trim(),
        type,
        icon: activeEmoji || "🏷️",
        color,
        is_default: false,
      };

      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      const { data, error } = await (supabase as any)
        .from("categories")
        .insert(newCategory)
        .select()
        .single();

      if (error) {
        setErrorMsg(error.message || "Gagal menambahkan kategori.");
        showError("Gagal Membuat Kategori", error.message || "Silakan coba lagi.");
        setLoading(false);
        setGlobalLoading(false);
        return;
      }

      showSuccess("Kategori Berhasil Dibuat!", `Kategori ${name.trim()} siap digunakan.`);
      setName("");
      setLoading(false);
      setGlobalLoading(false);

      if (onSuccess && data) {
        onSuccess(data);
      }

      router.refresh();
      onClose();
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : "Terjadi kesalahan.";
      setErrorMsg(msg);
      showError("Gagal Menyimpan", msg);
      setLoading(false);
      setGlobalLoading(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-[60] flex items-end sm:items-center justify-center p-0 sm:p-4 bg-black/60 backdrop-blur-xs animate-in fade-in duration-150"
      onClick={loading ? undefined : onClose}
      role="dialog"
      aria-modal="true"
      aria-label="Tambah kategori baru"
    >
      <div
        className="w-full sm:w-[490px] sm:max-w-[94vw] bg-canvas rounded-t-[2rem] sm:rounded-[2rem] border border-line shadow-2xl max-h-[92vh] sm:max-h-[88vh] flex flex-col overflow-hidden animate-in slide-in-from-bottom-4 duration-200"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="sm:hidden flex justify-center pt-2.5 pb-1 flex-shrink-0 bg-white">
          <div className="w-10 h-1 rounded-full bg-line-strong" />
        </div>

        <ProgressBar loading={loading} height="h-1" />

        <div className="flex items-center justify-between px-5 py-3.5 sm:px-6 sm:py-4 bg-white border-b border-line flex-shrink-0">
          <div>
            <h3 className="text-lg sm:text-xl font-extrabold text-ink font-display tracking-tight">
              Tambah kategori
            </h3>
            <p className="text-xs text-muted">Pilih nama, ikon, dan warna kategori kamu.</p>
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

        <form
          id="category-modal-form"
          onSubmit={handleSubmit}
          className="flex-1 overflow-y-auto p-5 sm:p-6 space-y-5"
        >
          {errorMsg && (
            <div className="p-3.5 rounded-2xl bg-loss-soft text-loss text-xs font-bold flex items-start gap-2">
              <AlertCircle className="w-4 h-4 flex-shrink-0 mt-0.5" />
              <span>{errorMsg}</span>
            </div>
          )}

          {/* Live Chip Preview */}
          <div className="rounded-3xl bg-white border border-line p-4 flex items-center justify-between">
            <div className="flex items-center gap-3 min-w-0">
              <span
                className="w-12 h-12 rounded-2xl flex items-center justify-center text-xl flex-shrink-0"
                style={{ backgroundColor: color }}
              >
                {activeEmoji}
              </span>
              <div className="min-w-0">
                <p className="text-sm font-bold text-ink truncate">
                  {name.trim() || "Nama kategori"}
                </p>
                <p className="text-xs text-muted">
                  {type === "expense"
                    ? "Pengeluaran"
                    : type === "income"
                    ? "Pemasukan"
                    : "Keduanya"}
                </p>
              </div>
            </div>
            <span className="text-[11px] font-bold text-subtle uppercase tracking-wider flex-shrink-0">
              Pratinjau
            </span>
          </div>

          {/* Name & Type */}
          <div className="rounded-3xl bg-white border border-line p-4 sm:p-5 space-y-4">
            <div>
              <label className="text-xs font-bold text-muted uppercase tracking-wider block mb-1.5">
                Nama kategori <span className="text-loss">*</span>
              </label>
              <input
                type="text"
                value={name}
                onChange={(e) => {
                  setName(e.target.value);
                  setErrorMsg("");
                }}
                placeholder="Contoh: Kopi & Nongkrong, Bonus, Parkir"
                className="w-full h-11 px-4 rounded-2xl border border-line bg-canvas focus:bg-white text-sm font-medium text-ink placeholder:text-subtle focus:border-ink focus:outline-none"
                autoFocus
              />
            </div>

            <div>
              <label className="text-xs font-bold text-muted uppercase tracking-wider block mb-2">
                Tipe transaksi
              </label>
              <div className="grid grid-cols-3 gap-1.5 p-1 rounded-full bg-canvas border border-line">
                {(
                  [
                    { id: "expense", label: "Keluar" },
                    { id: "income", label: "Masuk" },
                    { id: "both", label: "Keduanya" },
                  ] as const
                ).map((item) => (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => setType(item.id)}
                    className={`h-9 rounded-full text-xs font-bold transition-colors cursor-pointer ${
                      type === item.id ? "bg-ink text-white" : "text-muted hover:text-ink"
                    }`}
                  >
                    {item.label}
                  </button>
                ))}
              </div>
            </div>
          </div>

          {/* Icon Picker Grid */}
          <div className="rounded-3xl bg-white border border-line p-4 sm:p-5 space-y-3">
            <div className="flex items-center justify-between">
              <label className="text-xs font-bold text-muted uppercase tracking-wider">
                Pilih ikon
              </label>
              <span className="text-[11px] font-bold text-subtle">
                Terpilih: <span className="text-base ml-0.5">{activeEmoji}</span>
              </span>
            </div>

            <div className="grid grid-cols-7 gap-2">
              {CATEGORY_ICON_PRESETS.map((item) => {
                const isSelected = activeEmoji === item.emoji;
                return (
                  <button
                    key={item.emoji}
                    type="button"
                    onClick={() => {
                      setSelectedIcon(item.emoji);
                      setHasManualIcon(true);
                    }}
                    title={item.label}
                    aria-label={item.label}
                    aria-pressed={isSelected}
                    className={`h-11 rounded-2xl text-xl flex items-center justify-center transition-all cursor-pointer active:scale-95 ${
                      isSelected
                        ? "bg-ink ring-2 ring-offset-1 ring-ink scale-105"
                        : "bg-canvas hover:bg-neutral-soft border border-line"
                    }`}
                  >
                    {item.emoji}
                  </button>
                );
              })}
            </div>
          </div>

          {/* Color Palette */}
          <div className="space-y-2">
            <label className="text-xs font-bold text-muted uppercase tracking-wider block px-1">
              Warna label
            </label>
            <div className="flex items-center gap-2.5 flex-wrap px-1">
              {CATEGORY_COLORS.map((hex) => {
                const selected = color === hex;
                return (
                  <button
                    key={hex}
                    type="button"
                    onClick={() => setColor(hex)}
                    className={`w-8 h-8 rounded-full flex items-center justify-center transition-transform hover:scale-110 cursor-pointer ${
                      selected ? "ring-2 ring-offset-2 ring-ink" : ""
                    }`}
                    style={{ backgroundColor: hex }}
                    aria-label={`Pilih warna ${hex}`}
                  >
                    {selected && <Check className="w-4 h-4 text-white stroke-[3]" />}
                  </button>
                );
              })}
            </div>
          </div>
        </form>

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
            form="category-modal-form"
            disabled={loading}
            className="flex-1 h-12 rounded-full bg-lime hover:bg-lime-hover text-ink text-sm font-extrabold transition-all active:scale-[0.98] disabled:opacity-50 cursor-pointer"
          >
            {loading ? "Menyimpan..." : "Simpan kategori"}
          </button>
        </div>
      </div>
    </div>
  );
}
