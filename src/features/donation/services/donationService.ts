import { isSupabaseConfigured } from "../../../config/env";
import { parentSupabase } from "../../../config/parentSupabase";

export type DonationMethod = "bKash" | "Nagad" | "Rocket";

export type DonationRecord = {
  id: string;
  amountBdt: number;
  paymentMethod: string;
  status: string;
  createdAt: string;
};

type DonationRow = {
  id: string;
  amount_bdt: number;
  payment_method: string;
  status: string;
  created_at: string;
};

function throwSupabaseError(error: { message: string } | null) {
  if (error) {
    throw new Error(error.message);
  }
}

export const donationService = {
  async listMyDonations(): Promise<DonationRecord[]> {
    if (!isSupabaseConfigured) return [];

    const { data: sessionData, error: sessionError } =
      await parentSupabase.auth.getSession();
    throwSupabaseError(sessionError);

    const userId = sessionData.session?.user.id;
    if (!userId) return [];

    const { data, error } = await parentSupabase
      .from("donations")
      .select("id, amount_bdt, payment_method, status, created_at")
      .eq("parent_user_id", userId)
      .order("created_at", { ascending: false })
      .limit(20);

    throwSupabaseError(error);

    return ((data ?? []) as DonationRow[]).map((row) => ({
      id: row.id,
      amountBdt: Number(row.amount_bdt) || 0,
      paymentMethod: row.payment_method,
      status: row.status,
      createdAt: row.created_at,
    }));
  },

  async createDonation(
    amountBdt: number,
    paymentMethod: DonationMethod,
  ): Promise<DonationRecord> {
    if (!isSupabaseConfigured) {
      throw new Error("Supabase configuration পাওয়া যায়নি।");
    }

    const { data: sessionData, error: sessionError } =
      await parentSupabase.auth.getSession();
    throwSupabaseError(sessionError);

    const userId = sessionData.session?.user.id;
    if (!userId) {
      throw new Error("Database-এ donation record করতে Parent Login প্রয়োজন।");
    }

    const { data, error } = await parentSupabase
      .from("donations")
      .insert({
        parent_user_id: userId,
        amount_bdt: amountBdt,
        payment_method: paymentMethod,
        status: "pending",
      })
      .select("id, amount_bdt, payment_method, status, created_at")
      .single();

    throwSupabaseError(error);

    const row = data as DonationRow;
    return {
      id: row.id,
      amountBdt: Number(row.amount_bdt) || amountBdt,
      paymentMethod: row.payment_method,
      status: row.status,
      createdAt: row.created_at,
    };
  },
};
