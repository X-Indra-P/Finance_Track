// lib/utils/transaction.ts

/**
 * Checks if a transaction is an inter-wallet transfer (Transfer Antar Dompet).
 * Transfers are internal fund movements between user wallets and should not be counted
 * as operational income or regular spending expense.
 */
export function isTransferTransaction(tx: {
  categories?: { name?: string | null } | null;
  category_name?: string | null;
  note?: string | null;
}): boolean {
  if (!tx) return false;

  const categoryName = tx.categories?.name || tx.category_name;
  if (categoryName === "Transfer Antar Dompet") {
    return true;
  }

  if (typeof tx.note === "string") {
    const noteLower = tx.note.toLowerCase();
    if (
      noteLower.startsWith("transfer ke") ||
      noteLower.startsWith("transfer dari") ||
      noteLower.startsWith("transfer keluar") ||
      noteLower.startsWith("transfer masuk")
    ) {
      return true;
    }
  }

  return false;
}

/**
 * Checks if a transaction is a wallet balance reset (Reset Saldo).
 * Resetting a wallet balance to Rp 0 should not inflate operational expense/income stats.
 */
export function isBalanceResetTransaction(tx: {
  categories?: { name?: string | null } | null;
  category_name?: string | null;
  note?: string | null;
}): boolean {
  if (!tx) return false;

  const categoryName = tx.categories?.name || tx.category_name;
  if (
    categoryName === "Penyesuaian Saldo" &&
    typeof tx.note === "string" &&
    tx.note.toLowerCase().startsWith("reset saldo")
  ) {
    return true;
  }

  return false;
}

/**
 * Checks if a transaction is any wallet balance adjustment (Penyesuaian Saldo / Koreksi Saldo / Reset Saldo).
 * Balance adjustments reconcile wallet totals and should not inflate operational income/expense stats.
 */
export function isBalanceAdjustmentTransaction(tx: {
  categories?: { name?: string | null } | null;
  category_name?: string | null;
  note?: string | null;
}): boolean {
  if (!tx) return false;

  const categoryName = tx.categories?.name || tx.category_name;
  if (categoryName === "Penyesuaian Saldo") {
    return true;
  }

  if (typeof tx.note === "string") {
    const noteLower = tx.note.toLowerCase();
    if (
      noteLower.startsWith("koreksi saldo") ||
      noteLower.startsWith("penyesuaian saldo") ||
      noteLower.startsWith("reset saldo")
    ) {
      return true;
    }
  }

  return false;
}

/**
 * Checks if a transaction should be excluded from operational income/expense metrics
 * (e.g., inter-wallet transfers, balance adjustments, and wallet balance resets).
 */
export function isNonOperationalTransaction(tx: {
  categories?: { name?: string | null } | null;
  category_name?: string | null;
  note?: string | null;
}): boolean {
  return isTransferTransaction(tx) || isBalanceAdjustmentTransaction(tx);
}

