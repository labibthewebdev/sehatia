import { NextRequest, NextResponse } from "next/server";
import { getSession } from "@/lib/auth/session";
import { getSupabaseAdmin } from "@/lib/supabase/admin";
import { getOrCreateBusiness } from "@/lib/b2b/store";

export async function DELETE(
  _req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  const session = await getSession();
  if (!session) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const { id } = await context.params;
  const ownerKey = session.phoneNumber || session.userId;
  const { business, persisted } = await getOrCreateBusiness(ownerKey);

  if (!persisted) {
    return NextResponse.json({ success: true, persisted: false });
  }

  const supabaseAdmin = getSupabaseAdmin();
  await supabaseAdmin
    .from("transactions")
    .delete()
    .eq("id", id)
    .eq("business_id", business.id);

  return NextResponse.json({ success: true, persisted: true });
}
