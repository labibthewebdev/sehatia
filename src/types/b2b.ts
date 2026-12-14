export type TransactionType = "income" | "expense";
export type TransactionSource = "cs_booking" | "owner_receipt" | "manual";

export interface BusinessProfile {
  id: string;
  owner_key: string;
  business_name: string;
  niche: string;
  catalog_prompt: string;
  open_hours: string;
  plan_tier: "trial" | "rapi" | "laris" | "lengkap";
}

export interface ReceiptItem {
  name: string;
  qty: string;
  price: number;
}

export interface BusinessTransaction {
  id: string;
  business_id: string;
  tx_date: string;
  type: TransactionType;
  source: TransactionSource;
  category: string;
  summary: string;
  amount: number;
  items: ReceiptItem[];
  customer_name?: string | null;
  booking_time?: string | null;
  short_note?: string | null;
  created_at: string;
}

export interface GeminiReceiptAnalysis {
  is_transaction: boolean;
  type: TransactionType;
  category: string;
  summary: string;
  total_amount: number;
  items: ReceiptItem[];
  short_note_id: string;
}

export interface GeminiCSReply {
  reply_text: string;
  booking_confirmed: boolean;
  customer_name?: string;
  service_summary?: string;
  booking_time?: string;
  estimated_amount?: number;
}
