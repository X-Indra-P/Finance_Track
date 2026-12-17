// components/dashboard/CategoryBreakdown.tsx
"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import { ChevronRight, ChevronDown, ChevronUp } from "lucide-react";
import { formatRupiah } from "@/lib/utils/currency";
import { isNonOperationalTransaction } from "@/lib/utils/transaction";
import { getCategoryEmoji } from "@/lib/utils/category";

interface CategoryBreakdownProps {
  transactions: any[];
  balanceVisible: boolean;
  selectedMonth?: string;
}

interface CategoryStat {
  id: string;
  name: string;
  amount: number;
  percent: number;
  color: string;
  emoji: string;
}

const EXPENSE_PALETTE = [
  "#F5B041",
  "#F0614E",
  "#3B82F6",
  "#8B5CF6",
  "#14B8A6",
  "#EC4899",
  "#F97316",
];

const INCOME_PALETTE = [
  "#22C55E",
  "#F5B041",
  "#3B82F6",
  "#14B8A6",
  "#8B5CF6",
  "#EC4899",
];

function buildCategoryStats(
  transactions: any[],
  type: "expense" | "income",
  palette: string[]
): { items: CategoryStat[]; total: number } {
  const map = new Map<
    string,
    { id: string; name: string; amount: number; rawColor?: string | null; rawIcon?: string | null }
  >();

  for (const tx of transactions) {
    if (tx.type !== type) continue;
    if (isNonOperationalTransaction(tx)) continue;

    const catId = tx.category_id || tx.categories?.id || tx.categories?.name || "uncategorized";
    const catName = tx.categories?.name || "Lainnya";
    const existing = map.get(catId);
    if (existing) {
      existing.amount += Number(tx.amount) || 0;
    } else {
      map.set(catId, {
        id: String(catId),
        name: catName,
        amount: Number(tx.amount) || 0,
        rawColor: tx.categories?.color,
        rawIcon: tx.categories?.icon,
      });
    }
  }

  const sorted = Array.from(map.values())
    .filter((item) => item.amount > 0)
    .sort((a, b) => b.amount - a.amount);

  const total = sorted.reduce((sum, item) => sum + item.amount, 0);
  const usedColors = new Set<string>();

  const items: CategoryStat[] = sorted.map((item, idx) => {
    const candidate = item.rawColor?.toUpperCase();
    let chosenColor =
      candidate && /^#[0-9A-F]{6}$/i.test(candidate) && !usedColors.has(candidate)
        ? candidate
        : palette[idx % palette.length];

    if (usedColors.has(chosenColor.toUpperCase())) {
      chosenColor = palette[idx % palette.length];
    }
    usedColors.add(chosenColor.toUpperCase());

    const percent = total > 0 ? (item.amount / total) * 100 : 0;
    const emoji =
      getCategoryEmoji(item.name, item.rawIcon) ?? item.name[0]?.toUpperCase() ?? "•";

    return {
      id: item.id,
      name: item.name,
      amount: item.amount,
      percent,
      color: chosenColor,
      emoji,
    };
  });

  return { items, total };
}

function DonutChart({ items, total }: { items: CategoryStat[]; total: number }) {
  const radius = 42;
  const circumference = 2 * Math.PI * radius;

  let cumulativePercent = 0;

  return (
    <div className="relative w-32 h-32 sm:w-36 sm:h-36 flex-shrink-0">
      <svg viewBox="0 0 120 120" className="w-full h-full overflow-visible" aria-hidden="true">
        {/* Background ring */}
        <circle
          cx="60"
          cy="60"
          r={radius}
          fill="none"
          stroke="#F0EEE8"
          strokeWidth="22"
        />

        {/* Category segments */}
        {total > 0 &&
          items.map((item) => {
            const ratio = item.amount / total;
            const dash = ratio * circumference;
            const gap = Math.max(0, circumference - dash);
            const offset = -cumulativePercent * circumference;
            cumulativePercent += ratio;

            return (
              <circle
                key={item.id}
                cx="60"
                cy="60"
                r={radius}
                fill="none"
                stroke={item.color}
                strokeWidth="22"
                strokeDasharray={`${dash} ${gap}`}
                strokeDashoffset={offset}
                transform="rotate(-90 60 60)"
                className="transition-all duration-500"
              />
            );
          })}

        {/* Inner hole fill matching warm surface */}
        <circle cx="60" cy="60" r="31" fill="#FAF8F4" />
      </svg>
    </div>
  );
}

function BreakdownCard({
  title,
  href,
  items,
  total,
  balanceVisible,
  emptyLabel,
}: {
  title: string;
  href: string;
  items: CategoryStat[];
  total: number;
  balanceVisible: boolean;
  emptyLabel: string;
}) {
  const [expanded, setExpanded] = useState(false);

  const slots = Array.from({ length: 5 }, (_, i) => items[i] ?? null);
  const visibleList = expanded ? items : items.slice(0, 4);
  const mask = (val: string) => (balanceVisible ? val : "Rp ••••••");

  return (
    <article className="rounded-[2rem] bg-white border border-line p-5 sm:p-7 flex flex-col justify-between">
      <div>
        {/* Header */}
        <div className="flex items-center justify-between gap-3 mb-5">
          <h3 className="text-xl sm:text-2xl font-extrabold text-ink font-display tracking-tight">
            {title}
          </h3>
          <Link
            href={href}
            aria-label={`Lihat riwayat ${title.toLowerCase()}`}
            className="w-9 h-9 rounded-xl bg-ink text-white hover:bg-ink-soft flex items-center justify-center transition-colors flex-shrink-0"
          >
            <ChevronRight className="w-4 h-4 stroke-[2.5]" />
          </Link>
        </div>

        {/* Top: Donut + 5-slot Legend */}
        <div className="flex items-center gap-5 sm:gap-6">
          <DonutChart items={items} total={total} />

          <ul className="flex-1 min-w-0 space-y-2">
            {slots.map((slot, idx) =>
              slot ? (
                <li key={slot.id} className="flex items-center justify-between gap-2 text-xs sm:text-sm">
                  <div className="flex items-center gap-2.5 min-w-0">
                    <span
                      className="w-3.5 h-3.5 rounded-[5px] flex-shrink-0"
                      style={{ backgroundColor: slot.color }}
                    />
                    <span className="font-bold text-ink truncate">{slot.name}</span>
                  </div>
                  <span className="font-extrabold text-ink tabular-nums flex-shrink-0">
                    {slot.percent.toFixed(2)}%
                  </span>
                </li>
              ) : (
                <li
                  key={`empty-${idx}`}
                  className="flex items-center justify-between gap-2 text-xs sm:text-sm select-none"
                  aria-hidden="true"
                >
                  <div className="flex items-center gap-2.5 min-w-0">
                    <span className="w-3.5 h-3.5 rounded-[5px] bg-neutral-soft flex-shrink-0" />
                    <span className="font-semibold text-subtle tracking-widest">----</span>
                  </div>
                  <span className="font-bold text-subtle tabular-nums flex-shrink-0">0.00%</span>
                </li>
              )
            )}
          </ul>
        </div>

        {/* Bottom: Category Progress Bars */}
        <div className="mt-6 pt-5 border-t border-line">
          {items.length === 0 ? (
            <p className="text-xs sm:text-sm text-muted text-center py-3">{emptyLabel}</p>
          ) : (
            <ul className="space-y-4">
              {visibleList.map((item) => (
                <li key={item.id} className="flex items-center gap-3.5">
                  <span
                    className="w-11 h-11 rounded-2xl flex items-center justify-center text-xl flex-shrink-0 border border-line"
                    style={{ backgroundColor: `${item.color}1A` }}
                    aria-hidden="true"
                  >
                    {item.emoji}
                  </span>

                  <div className="flex-1 min-w-0">
                    <div className="flex items-baseline justify-between gap-2 mb-1.5">
                      <p className="text-sm font-bold text-ink truncate">{item.name}</p>
                      <p className="text-sm font-extrabold font-display text-ink tabular-nums flex-shrink-0">
                        {mask(formatRupiah(item.amount))}
                      </p>
                    </div>

                    <div className="flex items-center gap-3">
                      <div className="flex-1 h-2.5 rounded-full bg-neutral-soft overflow-hidden">
                        <div
                          className="h-full rounded-full transition-all duration-500"
                          style={{
                            width: `${Math.max(item.percent, 3)}%`,
                            backgroundColor: item.color,
                          }}
                        />
                      </div>
                      <span className="text-xs font-bold text-muted tabular-nums w-14 text-right flex-shrink-0">
                        {item.percent.toFixed(2)}%
                      </span>
                    </div>
                  </div>
                </li>
              ))}
            </ul>
          )}
        </div>
      </div>

      {items.length > 4 && (
        <button
          type="button"
          onClick={() => setExpanded((prev) => !prev)}
          className="mt-4 pt-3 border-t border-line w-full flex items-center justify-center gap-1.5 text-xs font-bold text-muted hover:text-ink transition-colors cursor-pointer"
        >
          {expanded ? (
            <>
              Sembunyikan <ChevronUp className="w-3.5 h-3.5" />
            </>
          ) : (
            <>
              Lihat semua ({items.length} kategori) <ChevronDown className="w-3.5 h-3.5" />
            </>
          )}
        </button>
      )}
    </article>
  );
}

export default function CategoryBreakdown({
  transactions,
  balanceVisible,
  selectedMonth,
}: CategoryBreakdownProps) {
  const expenseStats = useMemo(
    () => buildCategoryStats(transactions, "expense", EXPENSE_PALETTE),
    [transactions]
  );
  const incomeStats = useMemo(
    () => buildCategoryStats(transactions, "income", INCOME_PALETTE),
    [transactions]
  );

  const monthQuery = selectedMonth ? `&month=${selectedMonth}` : "";

  return (
    <section
      aria-label="Ringkasan pengeluaran dan pemasukan per kategori"
      className="grid grid-cols-1 lg:grid-cols-2 gap-4 sm:gap-5"
    >
      <BreakdownCard
        title="Pengeluaran"
        href={`/transactions?type=expense${monthQuery}`}
        items={expenseStats.items}
        total={expenseStats.total}
        balanceVisible={balanceVisible}
        emptyLabel="Belum ada pengeluaran tercatat di periode ini."
      />
      <BreakdownCard
        title="Pendapatan"
        href={`/transactions?type=income${monthQuery}`}
        items={incomeStats.items}
        total={incomeStats.total}
        balanceVisible={balanceVisible}
        emptyLabel="Belum ada pendapatan tercatat di periode ini."
      />
    </section>
  );
}
