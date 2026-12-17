// app/(app)/page.tsx
// Dashboard — Main financial overview page
import { createClient } from "@/lib/supabase/server";
import { redirect } from "next/navigation";
import DashboardClient from "@/components/dashboard/DashboardClient";

interface PageProps {
  searchParams: Promise<{ month?: string }>;
}

export default async function DashboardPage({ searchParams }: PageProps) {
  const params = await searchParams;
  const supabase = await createClient();

  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) redirect("/auth/login");

  const now = new Date();
  let year = now.getFullYear();
  let monthIdx = now.getMonth();

  if (params.month && /^\d{4}-\d{2}$/.test(params.month)) {
    const [y, m] = params.month.split("-").map(Number);
    if (y >= 2000 && y <= 2100 && m >= 1 && m <= 12) {
      year = y;
      monthIdx = m - 1;
    }
  }

  const selectedMonth = `${year}-${String(monthIdx + 1).padStart(2, "0")}`;
  const monthStart = new Date(year, monthIdx, 1, 0, 0, 0).toISOString();
  const monthEnd = new Date(year, monthIdx + 1, 0, 23, 59, 59, 999).toISOString();
  const prevStart = new Date(year, monthIdx - 1, 1, 0, 0, 0).toISOString();
  const prevEnd = new Date(year, monthIdx, 0, 23, 59, 59, 999).toISOString();

  // Fetch profile
  const { data: profile } = await supabase
    .from("profiles")
    .select("*")
    .eq("id", user.id)
    .single();

  // Fetch active wallets
  const { data: wallets } = await supabase
    .from("wallets")
    .select("*")
    .eq("user_id", user.id)
    .eq("is_active", true)
    .order("created_at", { ascending: true });

  // Fetch selected month's transactions
  const { data: currentMonthTxs } = await supabase
    .from("transactions")
    .select("*, wallets(id,name,icon,color,type), categories(id,name,icon,color)")
    .eq("user_id", user.id)
    .gte("transaction_date", monthStart)
    .lte("transaction_date", monthEnd)
    .eq("status", "completed")
    .order("transaction_date", { ascending: false });

  // Fetch previous month totals for % comparison
  const { data: prevMonthTxs } = await supabase
    .from("transactions")
    .select("type, amount, note, categories(name)")
    .eq("user_id", user.id)
    .gte("transaction_date", prevStart)
    .lte("transaction_date", prevEnd)
    .eq("status", "completed");

  // Fetch last 7 transactions for recent list
  const { data: recentTxs } = await supabase
    .from("transactions")
    .select("*, wallets(id,name,icon,color,type), categories(id,name,icon,color)")
    .eq("user_id", user.id)
    .order("transaction_date", { ascending: false })
    .limit(7);

  // Fetch yearly data for chart (Jan - Dec of selected year)
  const { data: yearlyTxs } = await supabase
    .from("transactions")
    .select("type, amount, transaction_date, note, categories(name)")
    .eq("user_id", user.id)
    .gte("transaction_date", `${year}-01-01T00:00:00Z`)
    .lte("transaction_date", `${year}-12-31T23:59:59Z`)
    .eq("status", "completed");

  return (
    <DashboardClient
      profile={profile}
      wallets={wallets ?? []}
      currentMonthTxs={currentMonthTxs ?? []}
      prevMonthTxs={prevMonthTxs ?? []}
      recentTxs={recentTxs ?? []}
      yearlyTxs={yearlyTxs ?? []}
      selectedMonth={selectedMonth}
    />
  );
}
