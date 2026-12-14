import { redirect } from "next/navigation";
import { getSession } from "@/lib/auth/session";
import { getSupabaseAdmin } from "@/lib/supabase/admin";
import { getJakartaDateString, getLastNDatesJakarta } from "@/lib/utils/date";
import { getOrCreateBusiness } from "@/lib/b2b/store";
import { BusinessTransaction } from "@/types/b2b";
import B2BDashboardClient from "./B2BDashboardClient";

export const dynamic = "force-dynamic";

export default async function DashboardPage() {
  const session = await getSession();
  if (!session) {
    redirect("/login");
  }

  const ownerKey = session.phoneNumber || session.userId;
  const { business, persisted } = await getOrCreateBusiness(ownerKey);

  const last7Dates = getLastNDatesJakarta(7);
  const startDate = last7Dates[0];
  const todayDate = getJakartaDateString();

  let initialTransactions: BusinessTransaction[] = [];
  if (persisted) {
    const supabaseAdmin = getSupabaseAdmin();
    const { data } = await supabaseAdmin
      .from("transactions")
      .select("*")
      .eq("business_id", business.id)
      .gte("tx_date", startDate)
      .order("created_at", { ascending: false });

    initialTransactions = (data || []) as BusinessTransaction[];
  }

  return (
    <B2BDashboardClient
      initialBusiness={business}
      initialTransactions={initialTransactions}
      last7Dates={last7Dates}
      todayDate={todayDate}
      persisted={persisted}
    />
  );
}
