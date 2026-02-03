export type Json =
  | string
  | number
  | boolean
  | null
  | { [key: string]: Json | undefined }
  | Json[];

export type Database = {
  public: {
    Tables: {
      users: {
        Row: {
          id: string;
          clerk_id: string;
          email: string;
          credits: number;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id?: string;
          clerk_id: string;
          email: string;
          credits?: number;
          created_at?: string;
          updated_at?: string;
        };
        Update: {
          id?: string;
          clerk_id?: string;
          email?: string;
          credits?: number;
          created_at?: string;
          updated_at?: string;
        };
      };
      analyses: {
        Row: {
          id: string;
          user_id: string | null;
          resume_text: string;
          job_description: string;
          resume_language: string;
          job_language: string;
          languages_match: boolean;
          score: number;
          analysis_result: Json;
          created_at: string;
        };
        Insert: {
          id?: string;
          user_id?: string | null;
          resume_text: string;
          job_description: string;
          resume_language: string;
          job_language: string;
          languages_match: boolean;
          score: number;
          analysis_result: Json;
          created_at?: string;
        };
        Update: {
          id?: string;
          user_id?: string | null;
          resume_text?: string;
          job_description?: string;
          resume_language?: string;
          job_language?: string;
          languages_match?: boolean;
          score?: number;
          analysis_result?: Json;
          created_at?: string;
        };
      };
      optimizations: {
        Row: {
          id: string;
          user_id: string;
          type: "for-job" | "general";
          original_resume_url: string;
          job_description: string | null;
          include_cover_letter: boolean;
          export_languages: string[];
          output_files: Json;
          credits_used: number;
          cost_breakdown: Json;
          created_at: string;
        };
        Insert: {
          id?: string;
          user_id: string;
          type: "for-job" | "general";
          original_resume_url: string;
          job_description?: string | null;
          include_cover_letter?: boolean;
          export_languages: string[];
          output_files: Json;
          credits_used: number;
          cost_breakdown: Json;
          created_at?: string;
        };
        Update: {
          id?: string;
          user_id?: string;
          type?: "for-job" | "general";
          original_resume_url?: string;
          job_description?: string | null;
          include_cover_letter?: boolean;
          export_languages?: string[];
          output_files?: Json;
          credits_used?: number;
          cost_breakdown?: Json;
          created_at?: string;
        };
      };
      credit_transactions: {
        Row: {
          id: string;
          user_id: string;
          package_id: string;
          credits: number;
          amount_cents: number;
          billing_id: string | null;
          payment_method: string | null;
          status: "pending" | "completed" | "failed" | "refunded";
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id?: string;
          user_id: string;
          package_id: string;
          credits: number;
          amount_cents: number;
          billing_id?: string | null;
          payment_method?: string | null;
          status?: "pending" | "completed" | "failed" | "refunded";
          created_at?: string;
          updated_at?: string;
        };
        Update: {
          id?: string;
          user_id?: string;
          package_id?: string;
          credits?: number;
          amount_cents?: number;
          billing_id?: string | null;
          payment_method?: string | null;
          status?: "pending" | "completed" | "failed" | "refunded";
          created_at?: string;
          updated_at?: string;
        };
      };
    };
    Views: {
      [_ in never]: never;
    };
    Functions: {
      can_buy_test_package: {
        Args: {
          p_user_id: string;
        };
        Returns: boolean;
      };
    };
    Enums: {
      [_ in never]: never;
    };
  };
}
