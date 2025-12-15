-- Enable Row Level Security on all tables
ALTER TABLE profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE lead_categories ENABLE ROW LEVEL SECURITY;
ALTER TABLE leads ENABLE ROW LEVEL SECURITY;
ALTER TABLE interactions ENABLE ROW LEVEL SECURITY;
ALTER TABLE deals ENABLE ROW LEVEL SECURITY;
ALTER TABLE commissions ENABLE ROW LEVEL SECURITY;

-- ============================================
-- HELPER FUNCTION FOR ADMIN CHECK
-- ============================================

-- Function to check if current user is admin (bypasses RLS)
CREATE OR REPLACE FUNCTION is_admin()
RETURNS BOOLEAN AS $$
BEGIN
  RETURN EXISTS (
    SELECT 1 FROM profiles
    WHERE id = auth.uid() AND role = 'admin'
  );
END;
$$ LANGUAGE plpgsql SECURITY DEFINER STABLE;

-- ============================================
-- PROFILES POLICIES
-- ============================================

-- Users can read their own profile
CREATE POLICY "Users can read own profile"
  ON profiles FOR SELECT
  USING (auth.uid() = id);

-- Admins can read all profiles (using helper function to avoid recursion)
CREATE POLICY "Admins can read all profiles"
  ON profiles FOR SELECT
  USING (is_admin());

-- Users can update their own profile (except role)
-- Note: Role change prevention should be handled at application level
CREATE POLICY "Users can update own profile"
  ON profiles FOR UPDATE
  USING (auth.uid() = id)
  WITH CHECK (auth.uid() = id);

-- Admins can insert/update profiles
CREATE POLICY "Admins can manage profiles"
  ON profiles FOR ALL
  USING (is_admin());

-- ============================================
-- LEAD CATEGORIES POLICIES
-- ============================================

-- All authenticated users can read categories
CREATE POLICY "Authenticated users can read categories"
  ON lead_categories FOR SELECT
  USING (auth.role() = 'authenticated');

-- Only admins can insert categories
CREATE POLICY "Only admins can insert categories"
  ON lead_categories FOR INSERT
  WITH CHECK (
    EXISTS (
      SELECT 1 FROM profiles
      WHERE id = auth.uid() AND role = 'admin'
    )
  );

-- Only admins can update categories
CREATE POLICY "Only admins can update categories"
  ON lead_categories FOR UPDATE
  USING (
    EXISTS (
      SELECT 1 FROM profiles
      WHERE id = auth.uid() AND role = 'admin'
    )
  );

-- Only admins can delete categories (but database prevents deletion if referenced)
CREATE POLICY "Only admins can delete categories"
  ON lead_categories FOR DELETE
  USING (
    EXISTS (
      SELECT 1 FROM profiles
      WHERE id = auth.uid() AND role = 'admin'
    )
  );

-- ============================================
-- LEADS POLICIES
-- ============================================

-- Sales reps can read their own leads
CREATE POLICY "Sales can read own leads"
  ON leads FOR SELECT
  USING (
    owner_id = auth.uid() OR
    EXISTS (
      SELECT 1 FROM profiles
      WHERE id = auth.uid() AND role = 'admin'
    )
  );

-- Sales reps can insert leads (must be owner)
CREATE POLICY "Sales can create leads"
  ON leads FOR INSERT
  WITH CHECK (owner_id = auth.uid());

-- Admins can insert leads for any owner
CREATE POLICY "Admins can create leads"
  ON leads FOR INSERT
  WITH CHECK (
    EXISTS (
      SELECT 1 FROM profiles
      WHERE id = auth.uid() AND role = 'admin'
    )
  );

-- Sales reps can update their own leads
CREATE POLICY "Sales can update own leads"
  ON leads FOR UPDATE
  USING (owner_id = auth.uid())
  WITH CHECK (owner_id = auth.uid());

-- Admins can update any lead
CREATE POLICY "Admins can update any lead"
  ON leads FOR UPDATE
  USING (
    EXISTS (
      SELECT 1 FROM profiles
      WHERE id = auth.uid() AND role = 'admin'
    )
  );

-- ============================================
-- INTERACTIONS POLICIES
-- ============================================

-- Users can read interactions for leads they own
CREATE POLICY "Users can read interactions for own leads"
  ON interactions FOR SELECT
  USING (
    EXISTS (
      SELECT 1 FROM leads
      WHERE leads.id = interactions.lead_id
      AND (leads.owner_id = auth.uid() OR
           EXISTS (
             SELECT 1 FROM profiles
             WHERE id = auth.uid() AND role = 'admin'
           ))
    )
  );

-- Users can insert interactions for leads they own
CREATE POLICY "Users can create interactions for own leads"
  ON interactions FOR INSERT
  WITH CHECK (
    EXISTS (
      SELECT 1 FROM leads
      WHERE leads.id = interactions.lead_id
      AND (leads.owner_id = auth.uid() OR
           EXISTS (
             SELECT 1 FROM profiles
             WHERE id = auth.uid() AND role = 'admin'
           ))
    )
    AND user_id = auth.uid()
  );

-- Interactions are immutable (no update/delete policies)

-- ============================================
-- DEALS POLICIES
-- ============================================

-- Users can read deals they own
CREATE POLICY "Users can read own deals"
  ON deals FOR SELECT
  USING (
    owner_id = auth.uid() OR
    EXISTS (
      SELECT 1 FROM profiles
      WHERE id = auth.uid() AND role = 'admin'
    )
  );

-- Users can create deals for leads they own
CREATE POLICY "Users can create deals for own leads"
  ON deals FOR INSERT
  WITH CHECK (
    EXISTS (
      SELECT 1 FROM leads
      WHERE leads.id = deals.lead_id
      AND leads.owner_id = auth.uid()
    )
    AND owner_id = auth.uid()
  );

-- Admins can create deals
CREATE POLICY "Admins can create deals"
  ON deals FOR INSERT
  WITH CHECK (
    EXISTS (
      SELECT 1 FROM profiles
      WHERE id = auth.uid() AND role = 'admin'
    )
  );

-- Users can update their own deals
CREATE POLICY "Users can update own deals"
  ON deals FOR UPDATE
  USING (owner_id = auth.uid())
  WITH CHECK (owner_id = auth.uid());

-- Admins can update any deal
CREATE POLICY "Admins can update any deal"
  ON deals FOR UPDATE
  USING (
    EXISTS (
      SELECT 1 FROM profiles
      WHERE id = auth.uid() AND role = 'admin'
    )
  );

-- ============================================
-- COMMISSIONS POLICIES
-- ============================================

-- Sales reps can read their own commissions
CREATE POLICY "Sales can read own commissions"
  ON commissions FOR SELECT
  USING (
    user_id = auth.uid() OR
    EXISTS (
      SELECT 1 FROM profiles
      WHERE id = auth.uid() AND role = 'admin'
    )
  );

-- Commissions are auto-created by trigger (no insert policy needed for users)
-- Only admins can insert commissions manually
CREATE POLICY "Admins can manage commissions"
  ON commissions FOR ALL
  USING (
    EXISTS (
      SELECT 1 FROM profiles
      WHERE id = auth.uid() AND role = 'admin'
    )
  );

-- Sales reps cannot update commissions (read-only)
-- Only admins can update (via the admin policy above)

