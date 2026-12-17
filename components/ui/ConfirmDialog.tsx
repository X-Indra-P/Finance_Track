// components/ui/ConfirmDialog.tsx
"use client";

import React, { useEffect } from "react";
import { AlertTriangle, AlertCircle, Info, Trash2, LogOut, X } from "lucide-react";
import ProgressBar from "./ProgressBar";

export interface ConfirmDialogProps {
  isOpen: boolean;
  title: string;
  description: string;
  confirmText?: string;
  cancelText?: string;
  variant?: "destructive" | "warning" | "default";
  iconType?: "trash" | "logout" | "warning" | "alert" | "info";
  loading?: boolean;
  onConfirm: () => void | Promise<void>;
  onClose: () => void;
}

export default function ConfirmDialog({
  isOpen,
  title,
  description,
  confirmText = "Konfirmasi",
  cancelText = "Batal",
  variant = "destructive",
  iconType,
  loading = false,
  onConfirm,
  onClose,
}: ConfirmDialogProps) {
  useEffect(() => {
    if (!isOpen) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape" && !loading) {
        onClose();
      }
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [isOpen, loading, onClose]);

  if (!isOpen) return null;

  const renderIcon = () => {
    if (iconType === "trash") return <Trash2 className="w-5 h-5" />;
    if (iconType === "logout") return <LogOut className="w-5 h-5" />;
    if (variant === "destructive") return <AlertTriangle className="w-5 h-5" />;
    if (variant === "warning") return <AlertCircle className="w-5 h-5" />;
    return <Info className="w-5 h-5" />;
  };

  const getIconContainerStyle = () => {
    if (variant === "destructive" || iconType === "trash") {
      return "bg-loss-soft text-loss";
    }
    if (variant === "warning" || iconType === "logout") {
      return "bg-amber-100 text-amber-800";
    }
    return "bg-lime text-ink";
  };

  const getConfirmButtonStyle = () => {
    if (variant === "destructive" || iconType === "trash") {
      return "bg-loss hover:opacity-90 text-white";
    }
    if (variant === "warning" || iconType === "logout") {
      return "bg-ink hover:bg-ink-soft text-white";
    }
    return "bg-lime hover:bg-lime-hover text-ink";
  };

  return (
    <div
      className="fixed inset-0 z-[100] flex items-center justify-center p-4 bg-black/60 backdrop-blur-xs animate-in fade-in duration-150"
      onClick={loading ? undefined : onClose}
      role="dialog"
      aria-modal="true"
    >
      <div
        className="relative w-full max-w-md bg-white rounded-[2rem] border border-line shadow-2xl overflow-hidden animate-in zoom-in-95 duration-150"
        onClick={(e) => e.stopPropagation()}
      >
        <ProgressBar loading={loading} height="h-1" />

        <div className="p-6 sm:p-7">
          <div className="flex items-start justify-between gap-3">
            <div
              className={`w-12 h-12 rounded-full flex items-center justify-center flex-shrink-0 ${getIconContainerStyle()}`}
            >
              {renderIcon()}
            </div>

            {!loading && (
              <button
                type="button"
                onClick={onClose}
                className="w-9 h-9 rounded-full bg-neutral-soft hover:bg-line flex items-center justify-center text-ink transition-colors cursor-pointer"
                aria-label="Tutup"
              >
                <X className="w-4 h-4" />
              </button>
            )}
          </div>

          <h3 className="text-lg sm:text-xl font-extrabold text-ink font-display tracking-tight mt-4">
            {title}
          </h3>
          <p className="text-sm text-muted mt-2 leading-relaxed">{description}</p>

          <div className="flex items-center gap-2.5 mt-6">
            <button
              type="button"
              onClick={onClose}
              disabled={loading}
              className="flex-1 h-11 px-4 rounded-full border border-line-strong bg-white hover:bg-neutral-soft text-ink text-sm font-bold transition-colors disabled:opacity-50 cursor-pointer"
            >
              {cancelText}
            </button>
            <button
              type="button"
              onClick={onConfirm}
              disabled={loading}
              className={`flex-1 h-11 px-5 rounded-full text-sm font-extrabold transition-all active:scale-[0.98] disabled:opacity-60 cursor-pointer ${getConfirmButtonStyle()}`}
            >
              {loading ? "Memproses..." : confirmText}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
