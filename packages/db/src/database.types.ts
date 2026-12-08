// Generated from supabase/migrations in the Supabase type format. Do not edit by hand.
// Regenerate after changing a migration:
//   npx supabase gen types typescript --local > packages/db/src/database.types.ts
// (needs the Supabase CLI and Docker, or use --project-id once the project exists)

export type Json =
  | string
  | number
  | boolean
  | null
  | { [key: string]: Json | undefined }
  | Json[]

export type Database = {
  public: {
    Tables: {
      check_up_usage: {
        Row: {
          created_at: string
          id: number
          ip_hash: string | null
          kind: string
        }
        Insert: {
          created_at?: string
          id?: never
          ip_hash?: string | null
          kind: string
        }
        Update: {
          created_at?: string
          id?: never
          ip_hash?: string | null
          kind?: string
        }
        Relationships: []
      }
      approval_tokens: {
        Row: {
          approval_id: string
          created_at: string
          expires_at: string
          id: string
          member_id: string
          org_id: string
          token_hash: string
          used_at: string | null
        }
        Insert: {
          approval_id: string
          created_at?: string
          expires_at?: string
          id?: string
          member_id: string
          org_id: string
          token_hash: string
          used_at?: string | null
        }
        Update: {
          approval_id?: string
          created_at?: string
          expires_at?: string
          id?: string
          member_id?: string
          org_id?: string
          token_hash?: string
          used_at?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "approval_tokens_approval_id_org_id_fkey"
            columns: ["approval_id", "org_id"]
            isOneToOne: false
            referencedRelation: "approvals"
            referencedColumns: ["id", "org_id"]
          },
          {
            foreignKeyName: "approval_tokens_member_id_org_id_fkey"
            columns: ["member_id", "org_id"]
            isOneToOne: false
            referencedRelation: "members"
            referencedColumns: ["id", "org_id"]
          },
        ]
      }
      approvals: {
        Row: {
          created_at: string
          decided_at: string | null
          decided_by: string | null
          decided_via: Database["public"]["Enums"]["decision_channel"] | null
          draft_id: string
          expires_at: string
          id: string
          note: string | null
          org_id: string
          requested_by: string | null
          review_id: string
          status: Database["public"]["Enums"]["approval_status"]
          updated_at: string
        }
        Insert: {
          created_at?: string
          decided_at?: string | null
          decided_by?: string | null
          decided_via?: Database["public"]["Enums"]["decision_channel"] | null
          draft_id: string
          expires_at?: string
          id?: string
          note?: string | null
          org_id: string
          requested_by?: string | null
          review_id: string
          status?: Database["public"]["Enums"]["approval_status"]
          updated_at?: string
        }
        Update: {
          created_at?: string
          decided_at?: string | null
          decided_by?: string | null
          decided_via?: Database["public"]["Enums"]["decision_channel"] | null
          draft_id?: string
          expires_at?: string
          id?: string
          note?: string | null
          org_id?: string
          requested_by?: string | null
          review_id?: string
          status?: Database["public"]["Enums"]["approval_status"]
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "approvals_draft_id_review_id_org_id_fkey"
            columns: ["draft_id", "review_id", "org_id"]
            isOneToOne: false
            referencedRelation: "drafts"
            referencedColumns: ["id", "review_id", "org_id"]
          },
        ]
      }
      audit_log: {
        Row: {
          action: string
          actor_kind: string
          actor_user_id: string | null
          created_at: string
          details: Json
          id: number
          org_id: string
          subject_id: string | null
          subject_table: string | null
        }
        Insert: {
          action: string
          actor_kind: string
          actor_user_id?: string | null
          created_at?: string
          details?: Json
          id?: never
          org_id: string
          subject_id?: string | null
          subject_table?: string | null
        }
        Update: {
          action?: string
          actor_kind?: string
          actor_user_id?: string | null
          created_at?: string
          details?: Json
          id?: never
          org_id?: string
          subject_id?: string | null
          subject_table?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "audit_log_org_id_fkey"
            columns: ["org_id"]
            isOneToOne: false
            referencedRelation: "organizations"
            referencedColumns: ["id"]
          },
        ]
      }
      drafts: {
        Row: {
          author_user_id: string | null
          body: string
          check_passed: boolean
          check_result: Json
          checker_version: string
          created_at: string
          id: string
          org_id: string
          review_id: string
          source: Database["public"]["Enums"]["draft_source"]
        }
        Insert: {
          author_user_id?: string | null
          body: string
          check_passed: boolean
          check_result: Json
          checker_version: string
          created_at?: string
          id?: string
          org_id: string
          review_id: string
          source: Database["public"]["Enums"]["draft_source"]
        }
        Update: {
          author_user_id?: string | null
          body?: string
          check_passed?: boolean
          check_result?: Json
          checker_version?: string
          created_at?: string
          id?: string
          org_id?: string
          review_id?: string
          source?: Database["public"]["Enums"]["draft_source"]
        }
        Relationships: [
          {
            foreignKeyName: "drafts_review_id_org_id_fkey"
            columns: ["review_id", "org_id"]
            isOneToOne: false
            referencedRelation: "reviews"
            referencedColumns: ["id", "org_id"]
          },
        ]
      }
      google_connections: {
        Row: {
          connected_by: string | null
          created_at: string
          google_account_id: string
          google_email: string
          id: string
          last_error: string | null
          org_id: string
          refresh_token_encrypted: string
          scopes: string[]
          status: Database["public"]["Enums"]["google_connection_status"]
          updated_at: string
        }
        Insert: {
          connected_by?: string | null
          created_at?: string
          google_account_id: string
          google_email: string
          id?: string
          last_error?: string | null
          org_id: string
          refresh_token_encrypted: string
          scopes?: string[]
          status?: Database["public"]["Enums"]["google_connection_status"]
          updated_at?: string
        }
        Update: {
          connected_by?: string | null
          created_at?: string
          google_account_id?: string
          google_email?: string
          id?: string
          last_error?: string | null
          org_id?: string
          refresh_token_encrypted?: string
          scopes?: string[]
          status?: Database["public"]["Enums"]["google_connection_status"]
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "google_connections_org_id_fkey"
            columns: ["org_id"]
            isOneToOne: false
            referencedRelation: "organizations"
            referencedColumns: ["id"]
          },
        ]
      }
      invites: {
        Row: {
          accepted_at: string | null
          created_at: string
          email: string
          expires_at: string
          id: string
          invited_by: string | null
          org_id: string
          role: Database["public"]["Enums"]["member_role"]
          token_hash: string
        }
        Insert: {
          accepted_at?: string | null
          created_at?: string
          email: string
          expires_at?: string
          id?: string
          invited_by?: string | null
          org_id: string
          role: Database["public"]["Enums"]["member_role"]
          token_hash: string
        }
        Update: {
          accepted_at?: string | null
          created_at?: string
          email?: string
          expires_at?: string
          id?: string
          invited_by?: string | null
          org_id?: string
          role?: Database["public"]["Enums"]["member_role"]
          token_hash?: string
        }
        Relationships: [
          {
            foreignKeyName: "invites_org_id_fkey"
            columns: ["org_id"]
            isOneToOne: false
            referencedRelation: "organizations"
            referencedColumns: ["id"]
          },
        ]
      }
      locations: {
        Row: {
          address: string | null
          created_at: string
          google_account_name: string
          google_connection_id: string | null
          google_location_name: string
          id: string
          is_active: boolean
          last_synced_at: string | null
          org_id: string
          phone: string | null
          timezone: string
          title: string
          updated_at: string
        }
        Insert: {
          address?: string | null
          created_at?: string
          google_account_name: string
          google_connection_id?: string | null
          google_location_name: string
          id?: string
          is_active?: boolean
          last_synced_at?: string | null
          org_id: string
          phone?: string | null
          timezone?: string
          title: string
          updated_at?: string
        }
        Update: {
          address?: string | null
          created_at?: string
          google_account_name?: string
          google_connection_id?: string | null
          google_location_name?: string
          id?: string
          is_active?: boolean
          last_synced_at?: string | null
          org_id?: string
          phone?: string | null
          timezone?: string
          title?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "locations_google_connection_id_org_id_fkey"
            columns: ["google_connection_id", "org_id"]
            isOneToOne: false
            referencedRelation: "google_connections"
            referencedColumns: ["id", "org_id"]
          },
          {
            foreignKeyName: "locations_org_id_fkey"
            columns: ["org_id"]
            isOneToOne: false
            referencedRelation: "organizations"
            referencedColumns: ["id"]
          },
        ]
      }
      members: {
        Row: {
          created_at: string
          display_name: string | null
          email: string
          email_alerts: boolean
          id: string
          org_id: string
          quiet_hours_end: string | null
          quiet_hours_start: string | null
          role: Database["public"]["Enums"]["member_role"]
          timezone: string
          updated_at: string
          user_id: string
        }
        Insert: {
          created_at?: string
          display_name?: string | null
          email: string
          email_alerts?: boolean
          id?: string
          org_id: string
          quiet_hours_end?: string | null
          quiet_hours_start?: string | null
          role: Database["public"]["Enums"]["member_role"]
          timezone?: string
          updated_at?: string
          user_id: string
        }
        Update: {
          created_at?: string
          display_name?: string | null
          email?: string
          email_alerts?: boolean
          id?: string
          org_id?: string
          quiet_hours_end?: string | null
          quiet_hours_start?: string | null
          role?: Database["public"]["Enums"]["member_role"]
          timezone?: string
          updated_at?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "members_org_id_fkey"
            columns: ["org_id"]
            isOneToOne: false
            referencedRelation: "organizations"
            referencedColumns: ["id"]
          },
        ]
      }
      organizations: {
        Row: {
          billing_customer_id: string | null
          billing_status: Database["public"]["Enums"]["billing_status"]
          billing_subscription_id: string | null
          business_type: Database["public"]["Enums"]["business_type"] | null
          created_at: string
          id: string
          name: string
          onboarding_completed_at: string | null
          phone: string | null
          plan: Database["public"]["Enums"]["plan"]
          sign_off: string | null
          tone: Database["public"]["Enums"]["reply_tone"]
          trial_ends_at: string
          updated_at: string
        }
        Insert: {
          billing_customer_id?: string | null
          billing_status?: Database["public"]["Enums"]["billing_status"]
          billing_subscription_id?: string | null
          business_type?: Database["public"]["Enums"]["business_type"] | null
          created_at?: string
          id?: string
          name: string
          onboarding_completed_at?: string | null
          phone?: string | null
          plan?: Database["public"]["Enums"]["plan"]
          sign_off?: string | null
          tone?: Database["public"]["Enums"]["reply_tone"]
          trial_ends_at?: string
          updated_at?: string
        }
        Update: {
          billing_customer_id?: string | null
          billing_status?: Database["public"]["Enums"]["billing_status"]
          billing_subscription_id?: string | null
          business_type?: Database["public"]["Enums"]["business_type"] | null
          created_at?: string
          id?: string
          name?: string
          onboarding_completed_at?: string | null
          phone?: string | null
          plan?: Database["public"]["Enums"]["plan"]
          sign_off?: string | null
          tone?: Database["public"]["Enums"]["reply_tone"]
          trial_ends_at?: string
          updated_at?: string
        }
        Relationships: []
      }
      posted_replies: {
        Row: {
          approval_id: string | null
          body: string
          check_count: number
          created_at: string
          draft_id: string
          id: string
          last_checked_at: string | null
          next_check_at: string | null
          org_id: string
          policy_violation: Json | null
          posted_at: string
          posted_by: string | null
          review_id: string
          state: Database["public"]["Enums"]["posted_reply_state"]
          updated_at: string
        }
        Insert: {
          approval_id?: string | null
          body: string
          check_count?: number
          created_at?: string
          draft_id: string
          id?: string
          last_checked_at?: string | null
          next_check_at?: string | null
          org_id: string
          policy_violation?: Json | null
          posted_at?: string
          posted_by?: string | null
          review_id: string
          state?: Database["public"]["Enums"]["posted_reply_state"]
          updated_at?: string
        }
        Update: {
          approval_id?: string | null
          body?: string
          check_count?: number
          created_at?: string
          draft_id?: string
          id?: string
          last_checked_at?: string | null
          next_check_at?: string | null
          org_id?: string
          policy_violation?: Json | null
          posted_at?: string
          posted_by?: string | null
          review_id?: string
          state?: Database["public"]["Enums"]["posted_reply_state"]
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "posted_replies_approval_id_org_id_fkey"
            columns: ["approval_id", "org_id"]
            isOneToOne: false
            referencedRelation: "approvals"
            referencedColumns: ["id", "org_id"]
          },
          {
            foreignKeyName: "posted_replies_draft_id_review_id_org_id_fkey"
            columns: ["draft_id", "review_id", "org_id"]
            isOneToOne: false
            referencedRelation: "drafts"
            referencedColumns: ["id", "review_id", "org_id"]
          },
        ]
      }
      reviews: {
        Row: {
          comment: string | null
          created_at: string
          existing_reply: string | null
          existing_reply_check: Json | null
          existing_reply_risky: boolean
          google_review_id: string
          id: string
          inbox_tab: string | null
          location_id: string
          org_id: string
          review_created_at: string
          review_updated_at: string | null
          reviewer_name: string | null
          star_rating: number
          status: Database["public"]["Enums"]["review_status"]
          updated_at: string
        }
        Insert: {
          comment?: string | null
          created_at?: string
          existing_reply?: string | null
          existing_reply_check?: Json | null
          existing_reply_risky?: boolean
          google_review_id: string
          id?: string
          inbox_tab?: never
          location_id: string
          org_id: string
          review_created_at: string
          review_updated_at?: string | null
          reviewer_name?: string | null
          star_rating: number
          status?: Database["public"]["Enums"]["review_status"]
          updated_at?: string
        }
        Update: {
          comment?: string | null
          created_at?: string
          existing_reply?: string | null
          existing_reply_check?: Json | null
          existing_reply_risky?: boolean
          google_review_id?: string
          id?: string
          inbox_tab?: never
          location_id?: string
          org_id?: string
          review_created_at?: string
          review_updated_at?: string | null
          reviewer_name?: string | null
          star_rating?: number
          status?: Database["public"]["Enums"]["review_status"]
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "reviews_location_id_org_id_fkey"
            columns: ["location_id", "org_id"]
            isOneToOne: false
            referencedRelation: "locations"
            referencedColumns: ["id", "org_id"]
          },
        ]
      }
      waitlist: {
        Row: {
          business_name: string | null
          business_type: Database["public"]["Enums"]["business_type"] | null
          created_at: string
          email: string
          id: string
          ip_hash: string | null
          place_id: string | null
          recheck_requested: boolean
          source: string | null
        }
        Insert: {
          business_name?: string | null
          business_type?: Database["public"]["Enums"]["business_type"] | null
          created_at?: string
          email: string
          id?: string
          ip_hash?: string | null
          place_id?: string | null
          recheck_requested?: boolean
          source?: string | null
        }
        Update: {
          business_name?: string | null
          business_type?: Database["public"]["Enums"]["business_type"] | null
          created_at?: string
          email?: string
          id?: string
          ip_hash?: string | null
          place_id?: string | null
          recheck_requested?: boolean
          source?: string | null
        }
        Relationships: []
      }
    }
    Views: {
      [_ in never]: never
    }
    Functions: {
      approve_reply: {
        Args: {
          p_draft_id: string
          p_org_id: string
          p_review_id: string
          p_user_id: string
          p_via: Database["public"]["Enums"]["decision_channel"]
        }
        Returns: string | null
      }
      consume_approval_token: {
        Args: { p_token_hash: string }
        Returns: Database["public"]["Tables"]["approval_tokens"]["Row"][]
      }
      create_organization: {
        Args: {
          p_business_type: Database["public"]["Enums"]["business_type"]
          p_display_name: string
          p_email: string
          p_name: string
          p_user_id: string
        }
        Returns: string
      }
    }
    Enums: {
      approval_status: "pending" | "approved" | "sent_back" | "expired"
      billing_status: "trialing" | "active" | "past_due" | "canceled"
      business_type: "dental" | "medical" | "vet" | "law" | "accounting" | "restaurant" | "retail" | "home_services" | "other"
      decision_channel: "app" | "email"
      draft_source: "ai" | "human" | "safe_rewrite"
      google_connection_status: "active" | "needs_reconnect" | "revoked"
      member_role: "owner" | "approver" | "suggester"
      plan: "free" | "friendly" | "protected" | "group"
      posted_reply_state: "verifying" | "live" | "held" | "removed"
      reply_tone: "warm" | "professional" | "brief"
      review_status: "needs_reply" | "awaiting_approval" | "approved" | "posted" | "live" | "held" | "skipped" | "had_reply"
    }
    CompositeTypes: {
      [_ in never]: never
    }
  }
}
