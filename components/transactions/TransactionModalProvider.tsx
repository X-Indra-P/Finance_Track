// components/transactions/TransactionModalProvider.tsx
"use client";

import React, { createContext, useContext, useState, useCallback } from "react";
import NewTransactionModal, { EditableTransaction } from "./NewTransactionModal";

interface TransactionModalContextType {
  openTransactionModal: (defaultType?: "income" | "expense") => void;
  openEditTransactionModal: (tx: EditableTransaction) => void;
  closeTransactionModal: () => void;
}

const TransactionModalContext = createContext<TransactionModalContextType | null>(null);

export function useTransactionModal() {
  const ctx = useContext(TransactionModalContext);
  if (!ctx) {
    throw new Error("useTransactionModal must be used within a TransactionModalProvider");
  }
  return ctx;
}

export default function TransactionModalProvider({
  children,
}: {
  children: React.ReactNode;
}) {
  const [isOpen, setIsOpen] = useState(false);
  const [defaultType, setDefaultType] = useState<"income" | "expense">("expense");
  const [editingTx, setEditingTx] = useState<EditableTransaction | null>(null);

  const openTransactionModal = useCallback((type: "income" | "expense" = "expense") => {
    setEditingTx(null);
    setDefaultType(type);
    setIsOpen(true);
  }, []);

  const openEditTransactionModal = useCallback((tx: EditableTransaction) => {
    setEditingTx(tx);
    setDefaultType(tx.type);
    setIsOpen(true);
  }, []);

  const closeTransactionModal = useCallback(() => {
    setIsOpen(false);
    setEditingTx(null);
  }, []);

  return (
    <TransactionModalContext.Provider
      value={{ openTransactionModal, openEditTransactionModal, closeTransactionModal }}
    >
      {children}
      <NewTransactionModal
        isOpen={isOpen}
        onClose={closeTransactionModal}
        defaultType={defaultType}
        editingTx={editingTx}
      />
    </TransactionModalContext.Provider>
  );
}
