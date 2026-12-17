// components/ui/MonthPicker.tsx
"use client";

import { useState, useEffect, useMemo } from "react";
import { Calendar, ChevronLeft, ChevronRight, ChevronDown } from "lucide-react";
import { format } from "date-fns";
import { id as localeId } from "date-fns/locale";

const MONTH_ITEMS = [
  { short: "Jan", full: "Januari" },
  { short: "Feb", full: "Februari" },
  { short: "Mar", full: "Maret" },
  { short: "Apr", full: "April" },
  { short: "Mei", full: "Mei" },
  { short: "Jun", full: "Juni" },
  { short: "Jul", full: "Juli" },
  { short: "Ags", full: "Agustus" },
  { short: "Sep", full: "September" },
  { short: "Okt", full: "Oktober" },
  { short: "Nov", full: "November" },
  { short: "Des", full: "Desember" },
];

interface MonthPickerProps {
  /** Selected month in YYYY-MM format */
  value: string;
  onChange: (nextMonth: string) => void;
  /** Show prev/next month arrows flanking the trigger */
  showStepArrows?: boolean;
  /** Stretch trigger to full container width (useful inside filter grids) */
  fullWidth?: boolean;
  /** Horizontal alignment of desktop popover */
  align?: "left" | "right";
}

function parseYearMonth(val: string) {
  if (/^\d{4}-\d{2}$/.test(val)) {
    const [y, m] = val.split("-").map(Number);
    if (y >= 2000 && y <= 2100 && m >= 1 && m <= 12) {
      return { year: y, monthIdx: m - 1 };
    }
  }
  const now = new Date();
  return { year: now.getFullYear(), monthIdx: now.getMonth() };
}

function formatYearMonth(year: number, monthIdx: number) {
  return `${year}-${String(monthIdx + 1).padStart(2, "0")}`;
}

export default function MonthPicker({
  value,
  onChange,
  showStepArrows = false,
  fullWidth = false,
  align = "right",
}: MonthPickerProps) {
  const { year: selectedYear, monthIdx: selectedMonthIdx } = useMemo(
    () => parseYearMonth(value),
    [value]
  );

  const [open, setOpen] = useState(false);
  const [viewYear, setViewYear] = useState(selectedYear);

  // Real-world current month (client-hydrated)
  const [todayYM, setTodayYM] = useState<{ year: number; monthIdx: number } | null>(null);
  useEffect(() => {
    const now = new Date();
    setTodayYM({ year: now.getFullYear(), monthIdx: now.getMonth() });
  }, []);

  useEffect(() => {
    if (open) setViewYear(selectedYear);
  }, [open, selectedYear]);

  useEffect(() => {
    if (!open) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") setOpen(false);
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [open]);

  const label = useMemo(
    () => format(new Date(selectedYear, selectedMonthIdx, 1), "MMMM yyyy", { locale: localeId }),
    [selectedYear, selectedMonthIdx]
  );

  const handleStep = (delta: number) => {
    const d = new Date(selectedYear, selectedMonthIdx + delta, 1);
    onChange(formatYearMonth(d.getFullYear(), d.getMonth()));
  };

  const handleSelectMonth = (mIdx: number) => {
    setOpen(false);
    const next = formatYearMonth(viewYear, mIdx);
    if (next !== formatYearMonth(selectedYear, selectedMonthIdx)) {
      onChange(next);
    }
  };

  const handleSelectToday = () => {
    const now = new Date();
    const next = formatYearMonth(now.getFullYear(), now.getMonth());
    setOpen(false);
    if (next !== formatYearMonth(selectedYear, selectedMonthIdx)) {
      onChange(next);
    }
  };

  const isViewingCurrentMonth =
    todayYM !== null &&
    selectedYear === todayYM.year &&
    selectedMonthIdx === todayYM.monthIdx;

  return (
    <div className={`relative ${fullWidth ? "w-full" : "inline-block"}`}>
      {/* Trigger */}
      {showStepArrows ? (
        <div className="inline-flex items-center h-10 p-1 rounded-full bg-white border border-line hover:border-line-strong transition-colors">
          <button
            type="button"
            onClick={() => handleStep(-1)}
            className="w-8 h-8 rounded-full hover:bg-neutral-soft flex items-center justify-center text-ink transition-colors cursor-pointer"
            aria-label="Bulan sebelumnya"
          >
            <ChevronLeft className="w-4 h-4" />
          </button>

          <button
            type="button"
            onClick={() => setOpen((prev) => !prev)}
            aria-expanded={open}
            aria-haspopup="dialog"
            className="h-8 px-3 rounded-full hover:bg-neutral-soft inline-flex items-center gap-1.5 text-xs sm:text-sm font-bold text-ink capitalize whitespace-nowrap transition-colors cursor-pointer"
          >
            <Calendar className="w-3.5 h-3.5 text-muted" />
            <span>{label}</span>
            <ChevronDown
              className={`w-3.5 h-3.5 text-muted transition-transform duration-150 ${
                open ? "rotate-180" : ""
              }`}
            />
          </button>

          <button
            type="button"
            onClick={() => handleStep(1)}
            className="w-8 h-8 rounded-full hover:bg-neutral-soft flex items-center justify-center text-ink transition-colors cursor-pointer"
            aria-label="Bulan berikutnya"
          >
            <ChevronRight className="w-4 h-4" />
          </button>
        </div>
      ) : (
        <button
          type="button"
          onClick={() => setOpen((prev) => !prev)}
          aria-expanded={open}
          aria-haspopup="dialog"
          className={`h-11 px-4 rounded-full border border-line hover:border-line-strong bg-white inline-flex items-center justify-between gap-2 text-sm font-medium text-ink transition-colors cursor-pointer ${
            fullWidth ? "w-full" : ""
          }`}
        >
          <span className="inline-flex items-center gap-2.5 truncate">
            <Calendar className="w-4 h-4 text-muted flex-shrink-0" />
            <span className="capitalize truncate">{label}</span>
          </span>
          <ChevronDown
            className={`w-4 h-4 text-muted flex-shrink-0 transition-transform duration-150 ${
              open ? "rotate-180" : ""
            }`}
          />
        </button>
      )}

      {/* Calendar Popover */}
      {open && (
        <>
          {/* Backdrop */}
          <div
            className="fixed inset-0 z-40 bg-black/30 sm:bg-transparent backdrop-blur-[1px] sm:backdrop-blur-none"
            onClick={() => setOpen(false)}
          />

          <div
            role="dialog"
            aria-label="Pilih bulan dan tahun"
            className={`fixed inset-x-4 top-24 mx-auto max-w-[320px] sm:inset-x-auto sm:top-12 sm:mx-0 sm:w-[300px] z-50 rounded-[1.75rem] bg-white border border-line shadow-2xl p-4 animate-in fade-in zoom-in-95 duration-150 ${
              align === "left" ? "sm:left-0" : "sm:right-0"
            }`}
          >
            {/* Year Navigation Header */}
            <div className="flex items-center justify-between px-1 pb-3 mb-3 border-b border-line">
              <button
                type="button"
                onClick={() => setViewYear((y) => y - 1)}
                disabled={viewYear <= 2000}
                className="w-9 h-9 rounded-full bg-neutral-soft hover:bg-line disabled:opacity-40 flex items-center justify-center text-ink transition-colors cursor-pointer"
                aria-label="Tahun sebelumnya"
              >
                <ChevronLeft className="w-4 h-4" />
              </button>

              <span className="text-base font-extrabold font-display text-ink tabular-nums">
                {viewYear}
              </span>

              <button
                type="button"
                onClick={() => setViewYear((y) => y + 1)}
                disabled={viewYear >= 2100}
                className="w-9 h-9 rounded-full bg-neutral-soft hover:bg-line disabled:opacity-40 flex items-center justify-center text-ink transition-colors cursor-pointer"
                aria-label="Tahun berikutnya"
              >
                <ChevronRight className="w-4 h-4" />
              </button>
            </div>

            {/* 12-Month Grid */}
            <div className="grid grid-cols-3 gap-1.5">
              {MONTH_ITEMS.map((m, idx) => {
                const isSelected = viewYear === selectedYear && idx === selectedMonthIdx;
                const isCurrentRealMonth =
                  todayYM !== null && viewYear === todayYM.year && idx === todayYM.monthIdx;

                return (
                  <button
                    key={m.short}
                    type="button"
                    onClick={() => handleSelectMonth(idx)}
                    aria-label={`${m.full} ${viewYear}`}
                    aria-pressed={isSelected}
                    className={`relative h-11 rounded-2xl text-xs font-bold transition-all cursor-pointer active:scale-95 flex items-center justify-center ${
                      isSelected
                        ? "bg-ink text-white"
                        : isCurrentRealMonth
                        ? "bg-lime-soft text-ink border border-lime hover:bg-lime"
                        : "bg-canvas text-ink hover:bg-neutral-soft"
                    }`}
                  >
                    <span>{m.short}</span>
                    {isCurrentRealMonth && (
                      <span
                        className={`absolute bottom-1.5 w-1.5 h-1.5 rounded-full ${
                          isSelected ? "bg-lime" : "bg-ink"
                        }`}
                      />
                    )}
                  </button>
                );
              })}
            </div>

            {/* Quick Footer */}
            <div className="mt-3 pt-3 border-t border-line flex items-center justify-between gap-2">
              <button
                type="button"
                onClick={() => setOpen(false)}
                className="h-9 px-3.5 rounded-full text-xs font-bold text-muted hover:bg-neutral-soft hover:text-ink transition-colors cursor-pointer"
              >
                Tutup
              </button>
              <button
                type="button"
                onClick={handleSelectToday}
                disabled={isViewingCurrentMonth}
                className={`h-9 px-4 rounded-full text-xs font-extrabold transition-all cursor-pointer ${
                  isViewingCurrentMonth
                    ? "bg-neutral-soft text-subtle cursor-default"
                    : "bg-lime hover:bg-lime-hover text-ink active:scale-95"
                }`}
              >
                Bulan ini
              </button>
            </div>
          </div>
        </>
      )}
    </div>
  );
}
