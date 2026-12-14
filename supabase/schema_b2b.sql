-- Skema B2B UMKM Assistant ("2 Pintu, 1 Otak": Beresin AI)
-- Jalankan di SQL Editor Supabase untuk menyimpan data bisnis & transaksi secara permanen.

CREATE TABLE IF NOT EXISTS businesses (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  owner_key VARCHAR(40) UNIQUE NOT NULL,
  business_name VARCHAR(120) NOT NULL DEFAULT 'Usaha Saya',
  niche VARCHAR(60) NOT NULL DEFAULT 'Klinik & Jasa',
  catalog_prompt TEXT NOT NULL DEFAULT '',
  open_hours VARCHAR(80) DEFAULT '09:00 - 21:00 WIB',
  plan_tier VARCHAR(20) DEFAULT 'trial',
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS transactions (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  business_id UUID NOT NULL REFERENCES businesses(id) ON DELETE CASCADE,
  tx_date DATE NOT NULL,
  type VARCHAR(15) NOT NULL CHECK (type IN ('income', 'expense')),
  source VARCHAR(30) NOT NULL DEFAULT 'owner_receipt',
  category VARCHAR(60) NOT NULL DEFAULT 'Operasional',
  summary VARCHAR(255) NOT NULL,
  amount BIGINT NOT NULL DEFAULT 0,
  items JSONB NOT NULL DEFAULT '[]'::jsonb,
  customer_name VARCHAR(100),
  booking_time VARCHAR(80),
  short_note TEXT,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_transactions_business_date
  ON transactions(business_id, tx_date DESC);
