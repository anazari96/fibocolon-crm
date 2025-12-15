export type Json =
  | string
  | number
  | boolean
  | null
  | { [key: string]: Json | undefined }
  | Json[]

export interface Database {
  public: {
    Tables: {
      profiles: {
        Row: {
          id: string
          full_name: string
          role: 'admin' | 'sales'
          commission_rate: number
          created_at: string
          updated_at: string
        }
        Insert: {
          id: string
          full_name: string
          role: 'admin' | 'sales'
          commission_rate?: number
          created_at?: string
          updated_at?: string
        }
        Update: {
          id?: string
          full_name?: string
          role?: 'admin' | 'sales'
          commission_rate?: number
          created_at?: string
          updated_at?: string
        }
      }
      lead_categories: {
        Row: {
          id: string
          name: string
          description: string | null
          created_at: string
          updated_at: string
        }
        Insert: {
          id?: string
          name: string
          description?: string | null
          created_at?: string
          updated_at?: string
        }
        Update: {
          id?: string
          name?: string
          description?: string | null
          created_at?: string
          updated_at?: string
        }
      }
      leads: {
        Row: {
          id: string
          company_name: string
          contact_name: string
          email: string | null
          phone: string | null
          source: string | null
          status: 'new' | 'contacted' | 'qualified' | 'negotiating' | 'won' | 'lost'
          category_id: string
          owner_id: string
          created_at: string
          updated_at: string
        }
        Insert: {
          id?: string
          company_name: string
          contact_name: string
          email?: string | null
          phone?: string | null
          source?: string | null
          status?: 'new' | 'contacted' | 'qualified' | 'negotiating' | 'won' | 'lost'
          category_id: string
          owner_id: string
          created_at?: string
          updated_at?: string
        }
        Update: {
          id?: string
          company_name?: string
          contact_name?: string
          email?: string | null
          phone?: string | null
          source?: string | null
          status?: 'new' | 'contacted' | 'qualified' | 'negotiating' | 'won' | 'lost'
          category_id?: string
          owner_id?: string
          created_at?: string
          updated_at?: string
        }
      }
      interactions: {
        Row: {
          id: string
          lead_id: string
          user_id: string
          type: 'call' | 'email' | 'meeting' | 'note'
          outcome: string | null
          notes: string | null
          created_at: string
        }
        Insert: {
          id?: string
          lead_id: string
          user_id: string
          type: 'call' | 'email' | 'meeting' | 'note'
          outcome?: string | null
          notes?: string | null
          created_at?: string
        }
        Update: {
          id?: string
          lead_id?: string
          user_id?: string
          type?: 'call' | 'email' | 'meeting' | 'note'
          outcome?: string | null
          notes?: string | null
          created_at?: string
        }
      }
      deals: {
        Row: {
          id: string
          lead_id: string
          owner_id: string
          stage: 'proposal' | 'negotiation' | 'closed_won' | 'closed_lost'
          expected_amount: number | null
          closed_amount: number | null
          close_date: string | null
          created_at: string
          updated_at: string
        }
        Insert: {
          id?: string
          lead_id: string
          owner_id: string
          stage?: 'proposal' | 'negotiation' | 'closed_won' | 'closed_lost'
          expected_amount?: number | null
          closed_amount?: number | null
          close_date?: string | null
          created_at?: string
          updated_at?: string
        }
        Update: {
          id?: string
          lead_id?: string
          owner_id?: string
          stage?: 'proposal' | 'negotiation' | 'closed_won' | 'closed_lost'
          expected_amount?: number | null
          closed_amount?: number | null
          close_date?: string | null
          created_at?: string
          updated_at?: string
        }
      }
      commissions: {
        Row: {
          id: string
          deal_id: string
          user_id: string
          deal_amount: number
          commission_rate: number
          commission_amount: number
          status: 'pending' | 'approved' | 'paid'
          created_at: string
          updated_at: string
        }
        Insert: {
          id?: string
          deal_id: string
          user_id: string
          deal_amount: number
          commission_rate: number
          commission_amount: number
          status?: 'pending' | 'approved' | 'paid'
          created_at?: string
          updated_at?: string
        }
        Update: {
          id?: string
          deal_id?: string
          user_id?: string
          deal_amount?: number
          commission_rate?: number
          commission_amount?: number
          status?: 'pending' | 'approved' | 'paid'
          created_at?: string
          updated_at?: string
        }
      }
    }
    Views: {
      [_ in never]: never
    }
    Functions: {
      [_ in never]: never
    }
    Enums: {
      [_ in never]: never
    }
  }
}

