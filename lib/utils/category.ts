// lib/utils/category.ts
// Emoji per kategori (memprioritaskan icon kustom yang dipilih user, fallback ke nama kategori)

export const CATEGORY_ICON_PRESETS = [
  // Makanan & Minuman
  { emoji: "🍜", label: "Makanan" },
  { emoji: "☕", label: "Kopi & Kafe" },
  { emoji: "🍔", label: "Jajanan" },
  { emoji: "🧋", label: "Minuman" },
  // Belanja & Gaya Hidup
  { emoji: "🛍️", label: "Belanja" },
  { emoji: "🛒", label: "Supermarket" },
  { emoji: "👕", label: "Pakaian" },
  { emoji: "🎁", label: "Hadiah" },
  // Transportasi & Perjalanan
  { emoji: "🚌", label: "Transportasi" },
  { emoji: "⛽", label: "BBM / Bensin" },
  { emoji: "🅿️", label: "Parkir" },
  { emoji: "✈️", label: "Liburan" },
  // Tagihan & Rumah
  { emoji: "🧾", label: "Tagihan" },
  { emoji: "⚡", label: "Listrik & Air" },
  { emoji: "📱", label: "Pulsa & Internet" },
  { emoji: "🏠", label: "Rumah" },
  // Hiburan, Kesehatan & Pendidikan
  { emoji: "🎬", label: "Hiburan" },
  { emoji: "🎮", label: "Game & Hobi" },
  { emoji: "💊", label: "Kesehatan" },
  { emoji: "🏋️", label: "Olahraga" },
  { emoji: "📚", label: "Pendidikan" },
  { emoji: "🐾", label: "Hewan Peliharaan" },
  // Pemasukan & Keuangan
  { emoji: "💼", label: "Gaji & Kerja" },
  { emoji: "💰", label: "Uang Masuk" },
  { emoji: "📈", label: "Investasi" },
  { emoji: "🏦", label: "Tabungan" },
  { emoji: "🤝", label: "Bisnis / Komisi" },
  { emoji: "🏷️", label: "Lainnya" },
] as const;

const EMOJI_RULES: Array<[RegExp, string]> = [
  [/kopi|cafe|kafe/i, "☕"],
  [/makan|minum|food|kuliner|resto/i, "🍜"],
  [/belanja|mart|shop/i, "🛍️"],
  [/transport|bensin|ojek|bbm/i, "🚌"],
  [/parkir/i, "🅿️"],
  [/tagihan|utilitas|listrik|air|internet|pulsa/i, "🧾"],
  [/hiburan|film|game|musik/i, "🎬"],
  [/kesehatan|obat|dokter/i, "💊"],
  [/rumah|kebutuhan/i, "🏠"],
  [/pendidikan|kursus|sekolah/i, "📚"],
  [/gaji|salary|freelance/i, "💼"],
  [/bonus|hadiah/i, "🎁"],
  [/investasi|saham|reksa/i, "📈"],
  [/transfer/i, "🔁"],
  [/penyesuaian|koreksi|reset/i, "⚖️"],
  [/biaya layanan|admin/i, "🧮"],
];

/**
 * Checks if a stored `categories.icon` value is a custom emoji/symbol
 * rather than a legacy ASCII Lucide slug (like "tag", "utensils", "briefcase").
 */
export function isCustomEmojiIcon(icon?: string | null): boolean {
  if (!icon) return false;
  const trimmed = icon.trim();
  if (!trimmed) return false;
  // Legacy icon names only contain ASCII letters, digits, hyphens, underscores
  return !/^[a-z0-9_-]+$/i.test(trimmed);
}

export function getCategoryEmoji(
  name?: string | null,
  icon?: string | null
): string | null {
  if (isCustomEmojiIcon(icon)) {
    return icon!.trim();
  }
  if (!name) return null;
  for (const [pattern, emoji] of EMOJI_RULES) {
    if (pattern.test(name)) return emoji;
  }
  return null;
}
