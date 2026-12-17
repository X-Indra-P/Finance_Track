// components/ui/CalculatorModal.tsx
"use client";

import { useState, useEffect, useCallback, useMemo } from "react";
import { X, Delete, Copy, Check, RotateCcw } from "lucide-react";

type Operator = "+" | "-" | "*" | "/";

interface HistoryItem {
  expression: string;
  result: string;
  rawResult: string;
}

interface Props {
  isOpen: boolean;
  onClose: () => void;
}

const OP_SYMBOL: Record<Operator, string> = {
  "+": "+",
  "-": "−",
  "*": "×",
  "/": "÷",
};

function isOperator(tok: string): tok is Operator {
  return tok === "+" || tok === "-" || tok === "*" || tok === "/";
}

function cleanFloat(n: number): number {
  if (!Number.isFinite(n)) return NaN;
  return parseFloat(n.toPrecision(12));
}

/** Format a numeric string (e.g. "12500.5") in Indonesian locale ("12.500,5") */
function formatNumberId(raw: string): string {
  if (!raw) return "0";
  const isNeg = raw.startsWith("-");
  const unsigned = isNeg ? raw.slice(1) : raw;
  const [intPart, decPart] = unsigned.split(".");
  const intNum = intPart ? parseInt(intPart, 10) : 0;
  const formattedInt = Number.isNaN(intNum) ? "0" : intNum.toLocaleString("id-ID");
  const sign = isNeg ? "-" : "";
  return decPart !== undefined ? `${sign}${formattedInt},${decPart}` : `${sign}${formattedInt}`;
}

/** Safely evaluate tokens ["100", "+", "50", "*", "2"] respecting * and / precedence */
function evaluateTokens(tokens: string[]): number | null {
  if (tokens.length === 0) return null;
  const trimmed = isOperator(tokens[tokens.length - 1]) ? tokens.slice(0, -1) : [...tokens];
  if (trimmed.length === 0) return null;

  // Pass 1: * and /
  const pass1: (number | "+" | "-")[] = [];
  let current = parseFloat(trimmed[0]);
  if (Number.isNaN(current)) return null;

  for (let i = 1; i < trimmed.length; i += 2) {
    const op = trimmed[i] as Operator;
    const nextVal = parseFloat(trimmed[i + 1]);
    if (Number.isNaN(nextVal)) return null;

    if (op === "*") {
      current = cleanFloat(current * nextVal);
    } else if (op === "/") {
      if (nextVal === 0) return NaN; // division by zero
      current = cleanFloat(current / nextVal);
    } else {
      pass1.push(current, op);
      current = nextVal;
    }
  }
  pass1.push(current);

  // Pass 2: + and -
  let total = pass1[0] as number;
  for (let i = 1; i < pass1.length; i += 2) {
    const op = pass1[i] as "+" | "-";
    const nextVal = pass1[i + 1] as number;
    total = op === "+" ? cleanFloat(total + nextVal) : cleanFloat(total - nextVal);
  }

  return total;
}

export default function CalculatorModal({ isOpen, onClose }: Props) {
  // Completed tokens before current input, e.g. ["25000", "+"]
  const [tokens, setTokens] = useState<string[]>([]);
  // Currently typed number string, e.g. "15000"
  const [currentInput, setCurrentInput] = useState<string>("0");
  const [justEvaluated, setJustEvaluated] = useState(false);
  const [errorText, setErrorText] = useState<string>("");
  const [history, setHistory] = useState<HistoryItem[]>([]);
  const [copied, setCopied] = useState(false);

  const handleClear = useCallback(() => {
    setTokens([]);
    setCurrentInput("0");
    setJustEvaluated(false);
    setErrorText("");
  }, []);

  const handleDigit = useCallback(
    (digits: string) => {
      setErrorText("");
      if (justEvaluated) {
        setTokens([]);
        setCurrentInput(digits === "000" ? "0" : digits);
        setJustEvaluated(false);
        return;
      }

      setCurrentInput((prev) => {
        if (prev === "" || prev === "0") {
          return digits === "000" || digits === "0" ? "0" : digits;
        }
        // Cap digits length to prevent overflow
        const plainDigits = prev.replace(/[-.]/g, "");
        if (plainDigits.length + digits.length > 15) return prev;
        return prev + digits;
      });
    },
    [justEvaluated]
  );

  const handleDecimal = useCallback(() => {
    setErrorText("");
    if (justEvaluated) {
      setTokens([]);
      setCurrentInput("0.");
      setJustEvaluated(false);
      return;
    }
    setCurrentInput((prev) => {
      if (!prev) return "0.";
      if (prev.includes(".")) return prev;
      return `${prev}.`;
    });
  }, [justEvaluated]);

  const handleOperator = useCallback(
    (op: Operator) => {
      setErrorText("");
      if (justEvaluated) {
        setTokens([currentInput || "0", op]);
        setCurrentInput("");
        setJustEvaluated(false);
        return;
      }

      if (currentInput !== "") {
        const cleaned = currentInput.endsWith(".") ? currentInput.slice(0, -1) : currentInput;
        setTokens((prev) => [...prev, cleaned || "0", op]);
        setCurrentInput("");
      } else if (tokens.length > 0 && isOperator(tokens[tokens.length - 1])) {
        // Replace trailing operator
        setTokens((prev) => [...prev.slice(0, -1), op]);
      } else {
        setTokens(["0", op]);
        setCurrentInput("");
      }
    },
    [currentInput, justEvaluated, tokens]
  );

  const handlePercent = useCallback(() => {
    setErrorText("");
    if (!currentInput || currentInput === "0") return;
    const val = parseFloat(currentInput);
    if (Number.isNaN(val)) return;

    // Financial percent: if preceded by `A +` or `A -`, compute `A * (val / 100)` (e.g. discount / tax)
    if (tokens.length >= 2) {
      const lastOp = tokens[tokens.length - 1];
      if (lastOp === "+" || lastOp === "-") {
        const baseVal = evaluateTokens(tokens.slice(0, -1));
        if (baseVal !== null && Number.isFinite(baseVal)) {
          const pctAmount = cleanFloat(baseVal * (val / 100));
          setCurrentInput(String(pctAmount));
          return;
        }
      }
    }

    setCurrentInput(String(cleanFloat(val / 100)));
  }, [currentInput, tokens]);

  const handleBackspace = useCallback(() => {
    setErrorText("");
    if (justEvaluated) {
      handleClear();
      return;
    }
    if (currentInput !== "") {
      const next = currentInput.slice(0, -1);
      if (next === "" || next === "-") {
        if (tokens.length === 0) {
          setCurrentInput("0");
        } else {
          setCurrentInput("");
        }
      } else {
        setCurrentInput(next);
      }
    } else if (tokens.length >= 2) {
      // Pop trailing operator and bring previous number back into currentInput
      const prevNumber = tokens[tokens.length - 2];
      setTokens((prev) => prev.slice(0, -2));
      setCurrentInput(prevNumber);
    }
  }, [currentInput, justEvaluated, tokens, handleClear]);

  const handleEquals = useCallback(() => {
    const allTokens =
      currentInput !== ""
        ? [...tokens, currentInput.endsWith(".") ? currentInput.slice(0, -1) : currentInput]
        : [...tokens];

    if (allTokens.length === 0) return;

    const result = evaluateTokens(allTokens);
    if (result === null) return;

    if (Number.isNaN(result) || !Number.isFinite(result)) {
      setErrorText("Tidak bisa dibagi 0");
      return;
    }

    const exprDisplay = allTokens
      .map((t) => (isOperator(t) ? ` ${OP_SYMBOL[t]} ` : formatNumberId(t)))
      .join("");
    const rawStr = String(result);
    const formattedResult = formatNumberId(rawStr);

    if (allTokens.length >= 3) {
      setHistory((prev) => [
        { expression: exprDisplay, result: formattedResult, rawResult: rawStr },
        ...prev.slice(0, 3),
      ]);
    }

    setTokens([]);
    setCurrentInput(rawStr);
    setJustEvaluated(true);
    setErrorText("");
  }, [currentInput, tokens]);

  // Keyboard support
  useEffect(() => {
    if (!isOpen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        onClose();
        return;
      }
      if (/^[0-9]$/.test(e.key)) {
        e.preventDefault();
        handleDigit(e.key);
      } else if (e.key === "." || e.key === ",") {
        e.preventDefault();
        handleDecimal();
      } else if (e.key === "+" || e.key === "-" || e.key === "*" || e.key === "/") {
        e.preventDefault();
        handleOperator(e.key as Operator);
      } else if (e.key === "%") {
        e.preventDefault();
        handlePercent();
      } else if (e.key === "Backspace") {
        e.preventDefault();
        handleBackspace();
      } else if (e.key === "Enter" || e.key === "=") {
        e.preventDefault();
        handleEquals();
      } else if (e.key === "c" || e.key === "C" || e.key === "Delete") {
        e.preventDefault();
        handleClear();
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [
    isOpen,
    onClose,
    handleDigit,
    handleDecimal,
    handleOperator,
    handlePercent,
    handleBackspace,
    handleEquals,
    handleClear,
  ]);

  const expressionLine = useMemo(() => {
    if (tokens.length === 0) return "";
    return tokens
      .map((t) => (isOperator(t) ? ` ${OP_SYMBOL[t]} ` : formatNumberId(t)))
      .join("");
  }, [tokens]);

  const livePreview = useMemo(() => {
    if (tokens.length === 0 || currentInput === "") return null;
    const all = [
      ...tokens,
      currentInput.endsWith(".") ? currentInput.slice(0, -1) : currentInput,
    ];
    if (all.length < 3) return null;
    const val = evaluateTokens(all);
    if (val === null || Number.isNaN(val) || !Number.isFinite(val)) return null;
    return formatNumberId(String(val));
  }, [tokens, currentInput]);

  if (!isOpen) return null;

  const mainDisplay = errorText
    ? errorText
    : currentInput !== ""
    ? formatNumberId(currentInput)
    : tokens.length >= 2
    ? formatNumberId(tokens[tokens.length - 2])
    : "0";

  const handleCopy = async () => {
    const rawToCopy =
      currentInput !== ""
        ? currentInput
        : tokens.length >= 2
        ? tokens[tokens.length - 2]
        : "0";
    try {
      await navigator.clipboard.writeText(Math.round(parseFloat(rawToCopy) || 0).toString());
      setCopied(true);
      setTimeout(() => setCopied(false), 1500);
    } catch {
      // Ignore clipboard failure
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-end sm:items-center justify-center p-0 sm:p-4 bg-black/60 backdrop-blur-xs animate-in fade-in duration-150"
      onClick={onClose}
      role="dialog"
      aria-modal="true"
      aria-label="Kalkulator cepat"
    >
      <div
        className="w-full sm:w-[390px] sm:max-w-[94vw] bg-canvas rounded-t-[2rem] sm:rounded-[2rem] border border-line shadow-2xl overflow-hidden flex flex-col animate-in slide-in-from-bottom-4 duration-200"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Mobile drag handle */}
        <div className="sm:hidden flex justify-center pt-2.5 pb-1 bg-white">
          <div className="w-10 h-1 rounded-full bg-line-strong" />
        </div>

        {/* Header */}
        <div className="flex items-center justify-between px-5 py-3.5 bg-white border-b border-line">
          <div>
            <h2 className="text-base sm:text-lg font-extrabold text-ink font-display tracking-tight">
              Kalkulator
            </h2>
            <p className="text-[11px] text-muted">Bisa diketik langsung dari keyboard</p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="w-9 h-9 rounded-full bg-neutral-soft hover:bg-line flex items-center justify-center text-ink transition-colors cursor-pointer"
            aria-label="Tutup kalkulator"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="p-4 sm:p-5 space-y-4">
          {/* Display Screen */}
          <div className="rounded-3xl bg-ink text-white p-4 sm:p-5 flex flex-col justify-between min-h-[126px]">
            <div className="flex items-center justify-between gap-2">
              <button
                type="button"
                onClick={handleCopy}
                className="inline-flex items-center gap-1.5 h-7 px-2.5 rounded-full bg-white/10 hover:bg-white/20 text-[11px] font-bold text-white/80 transition-colors cursor-pointer"
                title="Salin angka"
              >
                {copied ? (
                  <>
                    <Check className="w-3 h-3 text-lime" />
                    <span className="text-lime">Tersalin</span>
                  </>
                ) : (
                  <>
                    <Copy className="w-3 h-3" />
                    <span>Salin</span>
                  </>
                )}
              </button>

              <p className="text-xs text-white/55 font-medium tabular-nums truncate text-right flex-1">
                {expressionLine}
                {currentInput !== "" && tokens.length > 0 ? ` ${formatNumberId(currentInput)}` : ""}
              </p>
            </div>

            <div className="mt-3 text-right">
              <p
                className={`font-extrabold font-display tabular-nums tracking-tight break-all ${
                  errorText
                    ? "text-lg text-loss"
                    : mainDisplay.length > 13
                    ? "text-2xl sm:text-3xl"
                    : "text-3xl sm:text-4xl"
                }`}
              >
                {mainDisplay}
              </p>
              {livePreview && !errorText && (
                <p className="text-xs font-bold text-lime tabular-nums mt-1">
                  = {livePreview}
                </p>
              )}
            </div>
          </div>

          {/* Recent Tape (up to 3 items) */}
          {history.length > 0 && (
            <div className="rounded-2xl bg-white border border-line px-3.5 py-2.5 space-y-1">
              <div className="flex items-center justify-between text-[10px] font-bold text-subtle uppercase tracking-wider">
                <span>Riwayat hitung</span>
                <button
                  type="button"
                  onClick={() => setHistory([])}
                  className="inline-flex items-center gap-1 hover:text-ink cursor-pointer"
                >
                  <RotateCcw className="w-2.5 h-2.5" /> Bersihkan
                </button>
              </div>
              {history.map((item, idx) => (
                <button
                  key={`${item.expression}-${idx}`}
                  type="button"
                  onClick={() => {
                    setTokens([]);
                    setCurrentInput(item.rawResult);
                    setJustEvaluated(true);
                    setErrorText("");
                  }}
                  className="w-full flex items-center justify-between gap-2 text-xs py-0.5 hover:text-ink text-muted tabular-nums cursor-pointer"
                  title="Klik untuk pakai angka ini"
                >
                  <span className="truncate">{item.expression}</span>
                  <strong className="text-ink flex-shrink-0">= {item.result}</strong>
                </button>
              ))}
            </div>
          )}

          {/* Keypad */}
          <div className="grid grid-cols-4 gap-2 pb-[max(0.25rem,env(safe-area-inset-bottom))]">
            {/* Row 1 */}
            <button
              type="button"
              onClick={handleClear}
              className="h-13 rounded-2xl bg-loss-soft hover:opacity-90 text-loss text-base font-extrabold font-display transition-all active:scale-95 cursor-pointer"
            >
              C
            </button>
            <button
              type="button"
              onClick={handleBackspace}
              aria-label="Hapus digit terakhir"
              className="h-13 rounded-2xl bg-neutral-soft hover:bg-line text-ink flex items-center justify-center transition-all active:scale-95 cursor-pointer"
            >
              <Delete className="w-5 h-5" />
            </button>
            <button
              type="button"
              onClick={handlePercent}
              className="h-13 rounded-2xl bg-neutral-soft hover:bg-line text-ink text-base font-extrabold font-display transition-all active:scale-95 cursor-pointer"
            >
              %
            </button>
            <button
              type="button"
              onClick={() => handleOperator("/")}
              className="h-13 rounded-2xl bg-neutral-soft hover:bg-line text-ink text-xl font-extrabold font-display transition-all active:scale-95 cursor-pointer"
            >
              ÷
            </button>

            {/* Row 2 */}
            {(["7", "8", "9"] as const).map((d) => (
              <button
                key={d}
                type="button"
                onClick={() => handleDigit(d)}
                className="h-13 rounded-2xl bg-white border border-line hover:bg-neutral-soft text-ink text-lg font-extrabold font-display tabular-nums transition-all active:scale-95 cursor-pointer"
              >
                {d}
              </button>
            ))}
            <button
              type="button"
              onClick={() => handleOperator("*")}
              className="h-13 rounded-2xl bg-neutral-soft hover:bg-line text-ink text-xl font-extrabold font-display transition-all active:scale-95 cursor-pointer"
            >
              ×
            </button>

            {/* Row 3 */}
            {(["4", "5", "6"] as const).map((d) => (
              <button
                key={d}
                type="button"
                onClick={() => handleDigit(d)}
                className="h-13 rounded-2xl bg-white border border-line hover:bg-neutral-soft text-ink text-lg font-extrabold font-display tabular-nums transition-all active:scale-95 cursor-pointer"
              >
                {d}
              </button>
            ))}
            <button
              type="button"
              onClick={() => handleOperator("-")}
              className="h-13 rounded-2xl bg-neutral-soft hover:bg-line text-ink text-xl font-extrabold font-display transition-all active:scale-95 cursor-pointer"
            >
              −
            </button>

            {/* Row 4 */}
            {(["1", "2", "3"] as const).map((d) => (
              <button
                key={d}
                type="button"
                onClick={() => handleDigit(d)}
                className="h-13 rounded-2xl bg-white border border-line hover:bg-neutral-soft text-ink text-lg font-extrabold font-display tabular-nums transition-all active:scale-95 cursor-pointer"
              >
                {d}
              </button>
            ))}
            <button
              type="button"
              onClick={() => handleOperator("+")}
              className="h-13 rounded-2xl bg-neutral-soft hover:bg-line text-ink text-xl font-extrabold font-display transition-all active:scale-95 cursor-pointer"
            >
              +
            </button>

            {/* Row 5 */}
            <button
              type="button"
              onClick={() => handleDigit("000")}
              className="h-13 rounded-2xl bg-white border border-line hover:bg-neutral-soft text-ink text-sm font-extrabold font-display tabular-nums transition-all active:scale-95 cursor-pointer"
            >
              000
            </button>
            <button
              type="button"
              onClick={() => handleDigit("0")}
              className="h-13 rounded-2xl bg-white border border-line hover:bg-neutral-soft text-ink text-lg font-extrabold font-display tabular-nums transition-all active:scale-95 cursor-pointer"
            >
              0
            </button>
            <button
              type="button"
              onClick={handleDecimal}
              className="h-13 rounded-2xl bg-white border border-line hover:bg-neutral-soft text-ink text-xl font-extrabold font-display transition-all active:scale-95 cursor-pointer"
            >
              ,
            </button>
            <button
              type="button"
              onClick={handleEquals}
              className="h-13 rounded-2xl bg-lime hover:bg-lime-hover text-ink text-xl font-extrabold font-display transition-all active:scale-95 cursor-pointer"
            >
              =
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
