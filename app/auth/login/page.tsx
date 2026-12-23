// app/auth/login/page.tsx
"use client";

import { useState, Suspense } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { Eye, EyeOff, Clock, AlertCircle, CheckCircle2 } from "lucide-react";
import { createClient } from "@/lib/supabase/client";
import ProgressBar from "@/components/ui/ProgressBar";

const schema = z.object({
  email: z.string().email("Format email tidak valid"),
  password: z.string().min(1, "Kata sandi wajib diisi"),
});

type FormData = z.infer<typeof schema>;

function SessionExpiredBanner() {
  const searchParams = useSearchParams();
  const isExpired = searchParams.get("expired") === "1";
  const isVerified = searchParams.get("verified") === "1";

  if (isVerified) {
    return (
      <div className="mb-5 p-4 rounded-2xl bg-gain-soft text-gain text-xs flex items-start gap-2.5">
        <CheckCircle2 className="w-4 h-4 flex-shrink-0 mt-0.5" />
        <div>
          <p className="font-bold">Email berhasil dikonfirmasi!</p>
          <p className="mt-0.5 leading-relaxed">
            Akun DompetKu kamu sudah aktif. Silakan masuk dengan email dan kata sandimu.
          </p>
        </div>
      </div>
    );
  }

  if (!isExpired) return null;

  return (
    <div className="mb-5 p-4 rounded-2xl bg-amber-50 border border-amber-200 text-amber-950 text-xs flex items-start gap-2.5">
      <Clock className="w-4 h-4 text-amber-700 flex-shrink-0 mt-0.5" />
      <div>
        <p className="font-bold">Sesi kamu sudah berakhir</p>
        <p className="mt-0.5 text-amber-800 leading-relaxed">
          Demi keamanan catatan keuanganmu, silakan masuk kembali.
        </p>
      </div>
    </div>
  );
}

export default function LoginPage() {
  const router = useRouter();
  const supabase = createClient();
  const [showPass, setShowPass] = useState(false);
  const [serverError, setServerError] = useState("");
  const [loading, setLoading] = useState(false);

  const {
    register,
    handleSubmit,
    formState: { errors },
  } = useForm<FormData>({ resolver: zodResolver(schema) });

  const onSubmit = async (data: FormData) => {
    setLoading(true);
    setServerError("");
    const { error } = await supabase.auth.signInWithPassword({
      email: data.email,
      password: data.password,
    });
    if (error) {
      setServerError("Email atau kata sandi salah. Coba periksa kembali.");
      setLoading(false);
      return;
    }

    document.cookie = `dompetku_login_time=${Date.now()}; path=/; max-age=${6 * 60 * 60}; SameSite=Lax`;
    router.push("/");
    router.refresh();
  };

  return (
    <div className="w-full max-w-[960px] grid grid-cols-1 lg:grid-cols-11 gap-6 items-stretch">
      {/* Left visual card (desktop) */}
      <div className="hidden lg:flex lg:col-span-5 rounded-[2rem] bg-ink text-white p-8 flex-col justify-between">
        <div>
          <span className="inline-flex items-center h-8 px-3.5 rounded-full bg-lime text-ink text-xs font-extrabold">
            DompetKu
          </span>
          <h1 className="text-3xl font-extrabold font-display tracking-tight leading-snug mt-6">
            Pantau uang masuk, keluar, dan semua dompetmu di satu tempat.
          </h1>
          <p className="text-sm text-white/65 mt-3 leading-relaxed">
            Ringkas, cepat dicatat, dan jelas ke mana perginya uangmu setiap bulan.
          </p>
        </div>

        <div className="rounded-3xl bg-white/10 p-5 space-y-3 mt-10">
          <div className="flex items-center justify-between text-xs text-white/60">
            <span>Arus kas rapi</span>
            <span className="text-lime font-bold">Real-time</span>
          </div>
          <div className="flex items-center gap-2">
            <span className="h-2.5 flex-1 rounded-full bg-lime" />
            <span className="h-2.5 w-12 rounded-full bg-white/25" />
          </div>
          <p className="text-xs text-white/70">
            Transfer, koreksi, dan reset saldo tidak mengacaukan laporan pengeluaranmu.
          </p>
        </div>
      </div>

      {/* Form card */}
      <div className="lg:col-span-6 rounded-[2rem] bg-white border border-line overflow-hidden shadow-xs">
        <ProgressBar loading={loading} height="h-1" />

        <div className="p-6 sm:p-9">
          <div className="mb-6">
            <h2 className="text-2xl sm:text-3xl font-extrabold text-ink font-display tracking-tight">
              Selamat datang kembali
            </h2>
            <p className="text-sm text-muted mt-1">
              Masuk ke akun DompetKu untuk melanjutkan catatanmu.
            </p>
          </div>

          <Suspense fallback={null}>
            <SessionExpiredBanner />
          </Suspense>

          {serverError && (
            <div className="mb-5 p-3.5 rounded-2xl bg-loss-soft text-loss text-xs font-bold flex items-start gap-2">
              <AlertCircle className="w-4 h-4 flex-shrink-0 mt-0.5" />
              <span>{serverError}</span>
            </div>
          )}

          <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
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
                  autoComplete="current-password"
                  placeholder="Masukkan kata sandi"
                  {...register("password")}
                  className="w-full h-12 pl-4 pr-12 rounded-2xl border border-line bg-canvas focus:bg-white text-sm text-ink placeholder:text-subtle focus:border-ink focus:outline-none"
                />
                <button
                  type="button"
                  onClick={() => setShowPass(!showPass)}
                  className="absolute right-3 top-1/2 -translate-y-1/2 w-8 h-8 rounded-full flex items-center justify-center text-muted hover:text-ink cursor-pointer"
                  aria-label={showPass ? "Sembunyikan kata sandi" : "Tampilkan kata sandi"}
                >
                  {showPass ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                </button>
              </div>
              {errors.password && (
                <p className="text-xs text-loss font-bold mt-1.5">{errors.password.message}</p>
              )}
            </div>

            <button
              type="submit"
              disabled={loading}
              className="w-full h-12 rounded-full bg-lime hover:bg-lime-hover text-ink text-sm font-extrabold transition-all active:scale-[0.98] disabled:opacity-50 cursor-pointer mt-2"
            >
              {loading ? "Memproses..." : "Masuk sekarang"}
            </button>
          </form>

          <p className="text-center text-sm text-muted mt-6">
            Belum punya akun?{" "}
            <Link href="/auth/register" className="font-bold text-ink hover:underline">
              Daftar gratis
            </Link>
          </p>
        </div>
      </div>
    </div>
  );
}
