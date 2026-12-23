// app/auth/register/page.tsx
"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { Eye, EyeOff, AlertCircle, MailCheck } from "lucide-react";
import { createClient } from "@/lib/supabase/client";
import ProgressBar from "@/components/ui/ProgressBar";

const schema = z
  .object({
    full_name: z.string().min(2, "Nama minimal 2 karakter"),
    email: z.string().email("Format email tidak valid"),
    password: z
      .string()
      .min(8, "Kata sandi minimal 8 karakter")
      .regex(/[0-9]/, "Harus mengandung angka")
      .regex(/[^a-zA-Z0-9]/, "Harus mengandung simbol"),
    confirm_password: z.string(),
  })
  .refine((d) => d.password === d.confirm_password, {
    path: ["confirm_password"],
    message: "Konfirmasi kata sandi tidak cocok",
  });

type FormData = z.infer<typeof schema>;

function PasswordStrength({ value }: { value: string }) {
  if (!value) return null;
  const checks = [
    value.length >= 8,
    /[A-Z]/.test(value),
    /[0-9]/.test(value),
    /[^a-zA-Z0-9]/.test(value),
  ];
  const score = checks.filter(Boolean).length;
  const colors = ["", "#D9442F", "#F59E0B", "#22C55E", "#15803D"];
  const labels = ["", "Lemah", "Cukup", "Kuat", "Sangat kuat"];

  return (
    <div className="mt-2">
      <div className="flex gap-1.5 mb-1">
        {[1, 2, 3, 4].map((i) => (
          <div
            key={i}
            className="h-1.5 flex-1 rounded-full transition-colors"
            style={{ backgroundColor: i <= score ? colors[score] : "#ECE8E0" }}
          />
        ))}
      </div>
      <div className="flex justify-between text-[11px]">
        <span style={{ color: colors[score] }} className="font-bold">
          {labels[score]}
        </span>
        <span className="text-muted">Min. 8 karakter, angka &amp; simbol</span>
      </div>
    </div>
  );
}

export default function RegisterPage() {
  const router = useRouter();
  const supabase = createClient();
  const [showPass, setShowPass] = useState(false);
  const [showConfirm, setShowConfirm] = useState(false);
  const [serverError, setServerError] = useState("");
  const [registeredEmail, setRegisteredEmail] = useState("");
  const [loading, setLoading] = useState(false);

  const {
    register,
    handleSubmit,
    watch,
    formState: { errors },
  } = useForm<FormData>({ resolver: zodResolver(schema) });

  const passwordValue = watch("password", "");

  const onSubmit = async (data: FormData) => {
    setLoading(true);
    setServerError("");

      const siteOrigin = (
        process.env.NEXT_PUBLIC_SITE_URL ||
        (typeof window !== "undefined" && !window.location.origin.includes("localhost")
          ? window.location.origin
          : "https://financetrack-murex.vercel.app")
      ).replace(/\/$/, "");

      const { data: signUpData, error } = await supabase.auth.signUp({
        email: data.email,
        password: data.password,
        options: {
          data: { full_name: data.full_name },
          emailRedirectTo: `${siteOrigin}/auth/callback`,
        },
      });

      if(error) {
        setServerError(error.message);
        setLoading(false);
        return;
      }

    // If email confirmation is active in Supabase, session is null until verified
    if(!signUpData.session) {
        setRegisteredEmail(data.email);
    setLoading(false);
    return;
  }

  document.cookie = `dompetku_login_time=${Date.now()}; path=/; max-age=${6 * 60 * 60}; SameSite=Lax`;
  router.push("/");
  router.refresh();
};

return (
  <div className="w-full max-w-[960px] grid grid-cols-1 lg:grid-cols-11 gap-6 items-stretch">
    {/* Left visual card */}
    <div className="hidden lg:flex lg:col-span-5 rounded-[2rem] bg-lime text-ink p-8 flex-col justify-between">
      <div>
        <span className="inline-flex items-center h-8 px-3.5 rounded-full bg-ink text-white text-xs font-extrabold">
          Mulai dari nol
        </span>
        <h1 className="text-3xl font-extrabold font-display tracking-tight leading-snug mt-6">
          Bikin catatan keuangan yang enak dilihat setiap hari.
        </h1>
        <p className="text-sm text-ink/75 mt-3 leading-relaxed">
          Pisahkan saldo bank, e-wallet, dan uang tunai tanpa perlu spreadsheet rumit.
        </p>
      </div>

      <ul className="space-y-2.5 text-sm font-bold text-ink mt-10">
        <li className="flex items-center gap-2.5">
          <span className="w-6 h-6 rounded-full bg-ink text-lime flex items-center justify-center text-xs">
            ✓
          </span>
          Multi-dompet &amp; transfer instan
        </li>
        <li className="flex items-center gap-2.5">
          <span className="w-6 h-6 rounded-full bg-ink text-lime flex items-center justify-center text-xs">
            ✓
          </span>
          Ringkasan kategori otomatis per bulan
        </li>
        <li className="flex items-center gap-2.5">
          <span className="w-6 h-6 rounded-full bg-ink text-lime flex items-center justify-center text-xs">
            ✓
          </span>
          Koreksi &amp; reset saldo kapan saja
        </li>
      </ul>
    </div>

    {/* Form card */}
    <div className="lg:col-span-6 rounded-[2rem] bg-white border border-line overflow-hidden shadow-xs">
      <ProgressBar loading={loading} height="h-1" />

      <div className="p-6 sm:p-9">
        {registeredEmail ? (
          <div className="py-6 text-center space-y-4">
            <div className="w-16 h-16 rounded-full bg-lime text-ink flex items-center justify-center mx-auto">
              <MailCheck className="w-8 h-8" />
            </div>
            <h2 className="text-2xl font-extrabold text-ink font-display tracking-tight">
              Cek email kamu!
            </h2>
            <p className="text-sm text-muted leading-relaxed max-w-md mx-auto">
              Kami telah mengirimkan tautan konfirmasi akun ke{" "}
              <strong className="text-ink">{registeredEmail}</strong>. Klik tombol verifikasi di
              email tersebut untuk langsung masuk ke DompetKu.
            </p>
            <div className="pt-3">
              <Link
                href="/auth/login"
                className="inline-flex items-center justify-center h-12 px-7 rounded-full bg-ink hover:bg-ink-soft text-white text-sm font-extrabold transition-colors"
              >
                Ke halaman Masuk
              </Link>
            </div>
          </div>
        ) : (
          <>
            <div className="mb-6">
              <h2 className="text-2xl sm:text-3xl font-extrabold text-ink font-display tracking-tight">
                Buat akun baru
              </h2>
              <p className="text-sm text-muted mt-1">
                Isi data singkat di bawah untuk mulai memakai DompetKu.
              </p>
            </div>

            {serverError && (
              <div className="mb-5 p-3.5 rounded-2xl bg-loss-soft text-loss text-xs font-bold flex items-start gap-2">
                <AlertCircle className="w-4 h-4 flex-shrink-0 mt-0.5" />
                <span>{serverError}</span>
              </div>
            )}

            <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
              <div>
                <label className="text-xs font-bold text-muted uppercase tracking-wider block mb-1.5">
                  Nama panggilan / lengkap
                </label>
                <input
                  type="text"
                  autoComplete="name"
                  placeholder="Contoh: Indra Pramana"
                  {...register("full_name")}
                  className="w-full h-12 px-4 rounded-2xl border border-line bg-canvas focus:bg-white text-sm text-ink placeholder:text-subtle focus:border-ink focus:outline-none"
                />
                {errors.full_name && (
                  <p className="text-xs text-loss font-bold mt-1.5">{errors.full_name.message}</p>
                )}
              </div>

              <div>
                <label className="text-xs font-bold text-muted uppercase tracking-wider block mb-1.5">
                  Email
                </label>
                <input
                  type="email"
                  autoComplete="email"
                  placeholder="nama@email.com"
                  {...register("email")}
                  className="w-full h-12 px-4 rounded-2xl border border-line bg-canvas focus:bg-white text-sm text-ink placeholder:text-subtle focus:border-ink focus:outline-none"
                />
                {errors.email && (
                  <p className="text-xs text-loss font-bold mt-1.5">{errors.email.message}</p>
                )}
              </div>

              <div>
                <label className="text-xs font-bold text-muted uppercase tracking-wider block mb-1.5">
                  Kata sandi
                </label>
                <div className="relative">
                  <input
                    type={showPass ? "text" : "password"}
                    autoComplete="new-password"
                    placeholder="Minimal 8 karakter"
                    {...register("password")}
                    className="w-full h-12 pl-4 pr-12 rounded-2xl border border-line bg-canvas focus:bg-white text-sm text-ink placeholder:text-subtle focus:border-ink focus:outline-none"
                  />
                  <button
                    type="button"
                    onClick={() => setShowPass(!showPass)}
                    className="absolute right-3 top-1/2 -translate-y-1/2 w-8 h-8 rounded-full flex items-center justify-center text-muted hover:text-ink cursor-pointer"
                    aria-label="Tampilkan kata sandi"
                  >
                    {showPass ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                  </button>
                </div>
                <PasswordStrength value={passwordValue} />
                {errors.password && (
                  <p className="text-xs text-loss font-bold mt-1.5">{errors.password.message}</p>
                )}
              </div>

              <div>
                <label className="text-xs font-bold text-muted uppercase tracking-wider block mb-1.5">
                  Ulangi kata sandi
                </label>
                <div className="relative">
                  <input
                    type={showConfirm ? "text" : "password"}
                    autoComplete="new-password"
                    placeholder="Ketik ulang kata sandi"
                    {...register("confirm_password")}
                    className="w-full h-12 pl-4 pr-12 rounded-2xl border border-line bg-canvas focus:bg-white text-sm text-ink placeholder:text-subtle focus:border-ink focus:outline-none"
                  />
                  <button
                    type="button"
                    onClick={() => setShowConfirm(!showConfirm)}
                    className="absolute right-3 top-1/2 -translate-y-1/2 w-8 h-8 rounded-full flex items-center justify-center text-muted hover:text-ink cursor-pointer"
                    aria-label="Tampilkan konfirmasi kata sandi"
                  >
                    {showConfirm ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                  </button>
                </div>
                {errors.confirm_password && (
                  <p className="text-xs text-loss font-bold mt-1.5">
                    {errors.confirm_password.message}
                  </p>
                )}
              </div>

              <button
                type="submit"
                disabled={loading}
                className="w-full h-12 rounded-full bg-ink hover:bg-ink-soft text-white text-sm font-extrabold transition-all active:scale-[0.98] disabled:opacity-50 cursor-pointer mt-2"
              >
                {loading ? "Membuat akun..." : "Daftar & mulai catat"}
              </button>
            </form>

            <p className="text-center text-sm text-muted mt-6">
              Sudah punya akun?{" "}
              <Link href="/auth/login" className="font-bold text-ink hover:underline">
                Masuk di sini
              </Link>
            </p>
          </>
        )}
      </div>
    </div>
  </div>
);
}
