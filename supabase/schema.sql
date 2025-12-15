-- Enable UUID extension
CREATE EXTENSION IF NOT EXISTS "uuid-ossp";

-- Profiles table (linked to auth.users)
CREATE TABLE profiles (
  id UUID PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  full_name TEXT NOT NULL,
  role TEXT NOT NULL CHECK (role IN ('admin', 'sales')),
  commission_rate NUMERIC(5,4) NOT NULL DEFAULT 0.1000,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Lead Categories table
CREATE TABLE lead_categories (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  name TEXT NOT NULL UNIQUE,
  description TEXT,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Leads table
CREATE TABLE leads (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  company_name TEXT NOT NULL,
  contact_name TEXT NOT NULL,
  email TEXT,
  phone TEXT,
  source TEXT,
  status TEXT NOT NULL DEFAULT 'new' CHECK (status IN ('new', 'contacted', 'qualified', 'negotiating', 'won', 'lost')),
  category_id UUID NOT NULL REFERENCES lead_categories(id) ON DELETE RESTRICT,
  owner_id UUID NOT NULL REFERENCES profiles(id) ON DELETE RESTRICT,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Interactions table
CREATE TABLE interactions (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  lead_id UUID NOT NULL REFERENCES leads(id) ON DELETE CASCADE,
  user_id UUID NOT NULL REFERENCES profiles(id) ON DELETE RESTRICT,
  type TEXT NOT NULL CHECK (type IN ('call', 'email', 'meeting', 'note')),
  outcome TEXT,
  notes TEXT,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Deals table
CREATE TABLE deals (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  lead_id UUID NOT NULL REFERENCES leads(id) ON DELETE RESTRICT,
  owner_id UUID NOT NULL REFERENCES profiles(id) ON DELETE RESTRICT,
  stage TEXT NOT NULL DEFAULT 'proposal' CHECK (stage IN ('proposal', 'negotiation', 'closed_won', 'closed_lost')),
  expected_amount NUMERIC(12,2),
  closed_amount NUMERIC(12,2),
  close_date DATE,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  UNIQUE(lead_id) -- Only one active deal per lead
);

-- Commissions table
CREATE TABLE commissions (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  deal_id UUID NOT NULL REFERENCES deals(id) ON DELETE RESTRICT,
  user_id UUID NOT NULL REFERENCES profiles(id) ON DELETE RESTRICT,
  deal_amount NUMERIC(12,2) NOT NULL,
  commission_rate NUMERIC(5,4) NOT NULL,
  commission_amount NUMERIC(12,2) NOT NULL,
  status TEXT NOT NULL DEFAULT 'pending' CHECK (status IN ('pending', 'approved', 'paid')),
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Indexes for performance
CREATE INDEX idx_leads_owner_id ON leads(owner_id);
CREATE INDEX idx_leads_category_id ON leads(category_id);
CREATE INDEX idx_leads_status ON leads(status);
CREATE INDEX idx_interactions_lead_id ON interactions(lead_id);
CREATE INDEX idx_interactions_user_id ON interactions(user_id);
CREATE INDEX idx_deals_owner_id ON deals(owner_id);
CREATE INDEX idx_deals_lead_id ON deals(lead_id);
CREATE INDEX idx_deals_stage ON deals(stage);
CREATE INDEX idx_commissions_user_id ON commissions(user_id);
CREATE INDEX idx_commissions_deal_id ON commissions(deal_id);
CREATE INDEX idx_commissions_status ON commissions(status);

-- Function to update updated_at timestamp
CREATE OR REPLACE FUNCTION update_updated_at_column()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = NOW();
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

-- Triggers for updated_at
CREATE TRIGGER update_profiles_updated_at BEFORE UPDATE ON profiles
  FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

CREATE TRIGGER update_lead_categories_updated_at BEFORE UPDATE ON lead_categories
  FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

CREATE TRIGGER update_leads_updated_at BEFORE UPDATE ON leads
  FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

CREATE TRIGGER update_deals_updated_at BEFORE UPDATE ON deals
  FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

CREATE TRIGGER update_commissions_updated_at BEFORE UPDATE ON commissions
  FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

-- Function to auto-create commission when deal is closed_won
CREATE OR REPLACE FUNCTION create_commission_on_deal_close()
RETURNS TRIGGER AS $$
DECLARE
  v_commission_rate NUMERIC(5,4);
  v_existing_commission_id UUID;
BEGIN
  -- Only create commission when stage changes to closed_won
  IF NEW.stage = 'closed_won' AND (OLD IS NULL OR OLD.stage != 'closed_won') THEN
    -- Check if commission already exists for this deal
    SELECT id INTO v_existing_commission_id
    FROM commissions
    WHERE deal_id = NEW.id
    LIMIT 1;
    
    -- Only create if commission doesn't exist
    IF v_existing_commission_id IS NULL THEN
      -- Get commission rate from the owner's profile
      SELECT commission_rate INTO v_commission_rate
      FROM profiles
      WHERE id = NEW.owner_id;
      
      -- Create commission record
      INSERT INTO commissions (
        deal_id,
        user_id,
        deal_amount,
        commission_rate,
        commission_amount,
        status
      ) VALUES (
        NEW.id,
        NEW.owner_id,
        COALESCE(NEW.closed_amount, NEW.expected_amount, 0),
        COALESCE(v_commission_rate, 0.1000),
        COALESCE(NEW.closed_amount, NEW.expected_amount, 0) * COALESCE(v_commission_rate, 0.1000),
        'pending'
      );
    END IF;
  END IF;
  
  RETURN NEW;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Trigger to auto-create commission
CREATE TRIGGER trigger_create_commission_on_deal_close
  AFTER INSERT OR UPDATE ON deals
  FOR EACH ROW
  WHEN (NEW.stage = 'closed_won')
  EXECUTE FUNCTION create_commission_on_deal_close();

