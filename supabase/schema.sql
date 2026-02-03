-- Enable UUID extension
CREATE EXTENSION IF NOT EXISTS "uuid-ossp";

-- Users table
CREATE TABLE users (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  clerk_id TEXT UNIQUE NOT NULL,
  email TEXT NOT NULL,
  credits INTEGER DEFAULT 0 CHECK (credits >= 0),
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Analyses table (free feature)
CREATE TABLE analyses (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  user_id UUID REFERENCES users(id) ON DELETE SET NULL,
  resume_text TEXT NOT NULL,
  job_description TEXT NOT NULL,
  resume_language TEXT NOT NULL,
  job_language TEXT NOT NULL,
  languages_match BOOLEAN NOT NULL,
  score INTEGER NOT NULL CHECK (score >= 0 AND score <= 100),
  analysis_result JSONB NOT NULL,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Optimizations table (paid feature)
CREATE TABLE optimizations (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  user_id UUID REFERENCES users(id) ON DELETE CASCADE NOT NULL,
  type TEXT NOT NULL CHECK (type IN ('for-job', 'general')),
  original_resume_url TEXT NOT NULL,
  job_description TEXT,
  include_cover_letter BOOLEAN DEFAULT false,
  export_languages TEXT[] NOT NULL,
  output_files JSONB NOT NULL,
  credits_used INTEGER NOT NULL CHECK (credits_used > 0),
  cost_breakdown JSONB NOT NULL,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Credit transactions table
CREATE TABLE credit_transactions (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  user_id UUID REFERENCES users(id) ON DELETE CASCADE NOT NULL,
  package_id TEXT NOT NULL,
  credits INTEGER NOT NULL,
  amount_cents INTEGER NOT NULL,
  billing_id TEXT UNIQUE,
  payment_method TEXT,
  status TEXT NOT NULL DEFAULT 'pending' CHECK (status IN ('pending', 'completed', 'failed', 'refunded')),
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Indexes for performance
CREATE INDEX idx_analyses_user ON analyses(user_id);
CREATE INDEX idx_analyses_created ON analyses(created_at DESC);
CREATE INDEX idx_optimizations_user ON optimizations(user_id);
CREATE INDEX idx_optimizations_created ON optimizations(created_at DESC);
CREATE INDEX idx_transactions_user ON credit_transactions(user_id);
CREATE INDEX idx_transactions_billing ON credit_transactions(billing_id);
CREATE INDEX idx_transactions_status ON credit_transactions(status);
CREATE INDEX idx_users_clerk ON users(clerk_id);

-- Function to check if user can buy test package
CREATE OR REPLACE FUNCTION can_buy_test_package(p_user_id UUID)
RETURNS BOOLEAN AS $$
BEGIN
  RETURN NOT EXISTS (
    SELECT 1 FROM credit_transactions
    WHERE user_id = p_user_id
    AND package_id = 'test'
    AND status = 'completed'
  );
END;
$$ LANGUAGE plpgsql;

-- Function to update updated_at timestamp
CREATE OR REPLACE FUNCTION update_updated_at_column()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = NOW();
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

-- Triggers for updated_at
CREATE TRIGGER update_users_updated_at BEFORE UPDATE ON users
  FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

CREATE TRIGGER update_transactions_updated_at BEFORE UPDATE ON credit_transactions
  FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

-- Row Level Security (RLS) Policies

-- Enable RLS on all tables
ALTER TABLE users ENABLE ROW LEVEL SECURITY;
ALTER TABLE analyses ENABLE ROW LEVEL SECURITY;
ALTER TABLE optimizations ENABLE ROW LEVEL SECURITY;
ALTER TABLE credit_transactions ENABLE ROW LEVEL SECURITY;

-- Users policies
CREATE POLICY "Users can view own data" ON users
  FOR SELECT USING (clerk_id = auth.jwt() ->> 'sub');

CREATE POLICY "Users can update own data" ON users
  FOR UPDATE USING (clerk_id = auth.jwt() ->> 'sub');

-- Analyses policies (users can view their own + anonymous analyses)
CREATE POLICY "Users can view own analyses" ON analyses
  FOR SELECT USING (
    user_id IS NULL OR
    user_id IN (SELECT id FROM users WHERE clerk_id = auth.jwt() ->> 'sub')
  );

CREATE POLICY "Users can create analyses" ON analyses
  FOR INSERT WITH CHECK (
    user_id IS NULL OR
    user_id IN (SELECT id FROM users WHERE clerk_id = auth.jwt() ->> 'sub')
  );

-- Optimizations policies (only authenticated users)
CREATE POLICY "Users can view own optimizations" ON optimizations
  FOR SELECT USING (
    user_id IN (SELECT id FROM users WHERE clerk_id = auth.jwt() ->> 'sub')
  );

CREATE POLICY "Users can create optimizations" ON optimizations
  FOR INSERT WITH CHECK (
    user_id IN (SELECT id FROM users WHERE clerk_id = auth.jwt() ->> 'sub')
  );

-- Credit transactions policies
CREATE POLICY "Users can view own transactions" ON credit_transactions
  FOR SELECT USING (
    user_id IN (SELECT id FROM users WHERE clerk_id = auth.jwt() ->> 'sub')
  );

CREATE POLICY "Users can create transactions" ON credit_transactions
  FOR INSERT WITH CHECK (
    user_id IN (SELECT id FROM users WHERE clerk_id = auth.jwt() ->> 'sub')
  );

-- Storage policies for resumes bucket
-- NOTE: These policies should be created in the Supabase Dashboard Storage section

-- Allow authenticated users to upload their own files
-- CREATE POLICY "Users can upload own resumes"
-- ON storage.objects FOR INSERT
-- WITH CHECK (
--   bucket_id = 'resumes' AND
--   auth.jwt() ->> 'sub' = (storage.foldername(name))[1]
-- );

-- Allow authenticated users to view their own files
-- CREATE POLICY "Users can view own resumes"
-- ON storage.objects FOR SELECT
-- USING (
--   bucket_id = 'resumes' AND
--   auth.jwt() ->> 'sub' = (storage.foldername(name))[1]
-- );

-- Allow authenticated users to delete their own files
-- CREATE POLICY "Users can delete own resumes"
-- ON storage.objects FOR DELETE
-- USING (
--   bucket_id = 'resumes' AND
--   auth.jwt() ->> 'sub' = (storage.foldername(name))[1]
-- );
