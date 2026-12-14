export type Json =
  | string
  | number
  | boolean
  | null
  | { [key: string]: Json | undefined }
  | Json[];

export type Database = {
  graphql_public: {
    Tables: {
      [_ in never]: never;
    };
    Views: {
      [_ in never]: never;
    };
    Functions: {
      graphql: {
        Args: {
          extensions?: Json;
          operationName?: string;
          query?: string;
          variables?: Json;
        };
        Returns: Json;
      };
    };
    Enums: {
      [_ in never]: never;
    };
    CompositeTypes: {
      [_ in never]: never;
    };
  };
  public: {
    Tables: {
      document_files: {
        Row: {
          created_at: string;
          document_id: string;
          household_id: string;
          id: string;
          mime_type: string;
          side: Database["public"]["Enums"]["file_side"];
          size_bytes: number;
          storage_path: string;
          uploaded_by: string | null;
        };
        ComputedFields: never;
        Insert: {
          created_at?: string;
          document_id: string;
          household_id: string;
          id?: string;
          mime_type: string;
          side?: Database["public"]["Enums"]["file_side"];
          size_bytes: number;
          storage_path: string;
          uploaded_by?: string | null;
        };
        Update: {
          created_at?: string;
          document_id?: string;
          household_id?: string;
          id?: string;
          mime_type?: string;
          side?: Database["public"]["Enums"]["file_side"];
          size_bytes?: number;
          storage_path?: string;
          uploaded_by?: string | null;
        };
        Relationships: [
          {
            foreignKeyName: "document_files_document_id_household_id_fkey";
            columns: ["document_id", "household_id"];
            isOneToOne: false;
            referencedRelation: "documents";
            referencedColumns: ["id", "household_id"];
          },
          {
            foreignKeyName: "document_files_uploaded_by_fkey";
            columns: ["uploaded_by"];
            isOneToOne: false;
            referencedRelation: "profiles";
            referencedColumns: ["id"];
          },
        ];
      };
      documents: {
        Row: {
          created_at: string;
          created_by: string | null;
          expiry_date: string | null;
          household_id: string;
          id: string;
          issue_date: string | null;
          issuing_country: string | null;
          notes: string | null;
          number_last4: string | null;
          person_id: string;
          reminders_enabled: boolean;
          title: string;
          type: Database["public"]["Enums"]["document_type"];
          updated_at: string;
        };
        ComputedFields: never;
        Insert: {
          created_at?: string;
          created_by?: string | null;
          expiry_date?: string | null;
          household_id: string;
          id?: string;
          issue_date?: string | null;
          issuing_country?: string | null;
          notes?: string | null;
          number_last4?: string | null;
          person_id: string;
          reminders_enabled?: boolean;
          title: string;
          type: Database["public"]["Enums"]["document_type"];
          updated_at?: string;
        };
        Update: {
          created_at?: string;
          created_by?: string | null;
          expiry_date?: string | null;
          household_id?: string;
          id?: string;
          issue_date?: string | null;
          issuing_country?: string | null;
          notes?: string | null;
          number_last4?: string | null;
          person_id?: string;
          reminders_enabled?: boolean;
          title?: string;
          type?: Database["public"]["Enums"]["document_type"];
          updated_at?: string;
        };
        Relationships: [
          {
            foreignKeyName: "documents_created_by_fkey";
            columns: ["created_by"];
            isOneToOne: false;
            referencedRelation: "profiles";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "documents_household_id_fkey";
            columns: ["household_id"];
            isOneToOne: false;
            referencedRelation: "households";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "documents_person_id_household_id_fkey";
            columns: ["person_id", "household_id"];
            isOneToOne: false;
            referencedRelation: "people";
            referencedColumns: ["id", "household_id"];
          },
        ];
      };
      household_invites: {
        Row: {
          accepted_at: string | null;
          accepted_by: string | null;
          created_at: string;
          email: string;
          expires_at: string;
          household_id: string;
          id: string;
          invited_by: string | null;
          revoked_at: string | null;
          role: Database["public"]["Enums"]["household_role"];
          token_hash: string;
        };
        ComputedFields: never;
        Insert: {
          accepted_at?: string | null;
          accepted_by?: string | null;
          created_at?: string;
          email: string;
          expires_at?: string;
          household_id: string;
          id?: string;
          invited_by?: string | null;
          revoked_at?: string | null;
          role?: Database["public"]["Enums"]["household_role"];
          token_hash: string;
        };
        Update: {
          accepted_at?: string | null;
          accepted_by?: string | null;
          created_at?: string;
          email?: string;
          expires_at?: string;
          household_id?: string;
          id?: string;
          invited_by?: string | null;
          revoked_at?: string | null;
          role?: Database["public"]["Enums"]["household_role"];
          token_hash?: string;
        };
        Relationships: [
          {
            foreignKeyName: "household_invites_accepted_by_fkey";
            columns: ["accepted_by"];
            isOneToOne: false;
            referencedRelation: "profiles";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "household_invites_household_id_fkey";
            columns: ["household_id"];
            isOneToOne: false;
            referencedRelation: "households";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "household_invites_invited_by_fkey";
            columns: ["invited_by"];
            isOneToOne: false;
            referencedRelation: "profiles";
            referencedColumns: ["id"];
          },
        ];
      };
      household_members: {
        Row: {
          created_at: string;
          household_id: string;
          role: Database["public"]["Enums"]["household_role"];
          user_id: string;
        };
        ComputedFields: never;
        Insert: {
          created_at?: string;
          household_id: string;
          role?: Database["public"]["Enums"]["household_role"];
          user_id: string;
        };
        Update: {
          created_at?: string;
          household_id?: string;
          role?: Database["public"]["Enums"]["household_role"];
          user_id?: string;
        };
        Relationships: [
          {
            foreignKeyName: "household_members_household_id_fkey";
            columns: ["household_id"];
            isOneToOne: false;
            referencedRelation: "households";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "household_members_user_id_fkey";
            columns: ["user_id"];
            isOneToOne: false;
            referencedRelation: "profiles";
            referencedColumns: ["id"];
          },
        ];
      };
      households: {
        Row: {
          base_currency: string;
          created_at: string;
          created_by: string | null;
          id: string;
          name: string;
          updated_at: string;
        };
        ComputedFields: never;
        Insert: {
          base_currency?: string;
          created_at?: string;
          created_by?: string | null;
          id?: string;
          name: string;
          updated_at?: string;
        };
        Update: {
          base_currency?: string;
          created_at?: string;
          created_by?: string | null;
          id?: string;
          name?: string;
          updated_at?: string;
        };
        Relationships: [
          {
            foreignKeyName: "households_created_by_fkey";
            columns: ["created_by"];
            isOneToOne: false;
            referencedRelation: "profiles";
            referencedColumns: ["id"];
          },
        ];
      };
      people: {
        Row: {
          color: string;
          created_at: string;
          created_by: string | null;
          display_name: string;
          household_id: string;
          id: string;
          relationship: string | null;
          updated_at: string;
          user_id: string | null;
        };
        ComputedFields: never;
        Insert: {
          color?: string;
          created_at?: string;
          created_by?: string | null;
          display_name: string;
          household_id: string;
          id?: string;
          relationship?: string | null;
          updated_at?: string;
          user_id?: string | null;
        };
        Update: {
          color?: string;
          created_at?: string;
          created_by?: string | null;
          display_name?: string;
          household_id?: string;
          id?: string;
          relationship?: string | null;
          updated_at?: string;
          user_id?: string | null;
        };
        Relationships: [
          {
            foreignKeyName: "people_created_by_fkey";
            columns: ["created_by"];
            isOneToOne: false;
            referencedRelation: "profiles";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "people_household_id_fkey";
            columns: ["household_id"];
            isOneToOne: false;
            referencedRelation: "households";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "people_user_id_fkey";
            columns: ["user_id"];
            isOneToOne: false;
            referencedRelation: "profiles";
            referencedColumns: ["id"];
          },
        ];
      };
      profiles: {
        Row: {
          active_household_id: string | null;
          created_at: string;
          email: string;
          full_name: string | null;
          id: string;
          timezone: string;
          updated_at: string;
        };
        ComputedFields: never;
        Insert: {
          active_household_id?: string | null;
          created_at?: string;
          email: string;
          full_name?: string | null;
          id: string;
          timezone?: string;
          updated_at?: string;
        };
        Update: {
          active_household_id?: string | null;
          created_at?: string;
          email?: string;
          full_name?: string | null;
          id?: string;
          timezone?: string;
          updated_at?: string;
        };
        Relationships: [
          {
            foreignKeyName: "profiles_active_household_fk";
            columns: ["active_household_id"];
            isOneToOne: false;
            referencedRelation: "households";
            referencedColumns: ["id"];
          },
        ];
      };
      reminder_log: {
        Row: {
          attempts: number;
          created_at: string;
          document_id: string | null;
          due_date: string;
          error: string | null;
          household_id: string;
          id: number;
          offset_days: number;
          provider_message_id: string | null;
          sent_at: string | null;
          status: Database["public"]["Enums"]["reminder_status"];
          subject: string | null;
          subscription_id: string | null;
          user_id: string;
        };
        ComputedFields: never;
        Insert: {
          attempts?: number;
          created_at?: string;
          document_id?: string | null;
          due_date: string;
          error?: string | null;
          household_id: string;
          id?: never;
          offset_days: number;
          provider_message_id?: string | null;
          sent_at?: string | null;
          status?: Database["public"]["Enums"]["reminder_status"];
          subject?: string | null;
          subscription_id?: string | null;
          user_id: string;
        };
        Update: {
          attempts?: number;
          created_at?: string;
          document_id?: string | null;
          due_date?: string;
          error?: string | null;
          household_id?: string;
          id?: never;
          offset_days?: number;
          provider_message_id?: string | null;
          sent_at?: string | null;
          status?: Database["public"]["Enums"]["reminder_status"];
          subject?: string | null;
          subscription_id?: string | null;
          user_id?: string;
        };
        Relationships: [
          {
            foreignKeyName: "reminder_log_document_id_fkey";
            columns: ["document_id"];
            isOneToOne: false;
            referencedRelation: "documents";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "reminder_log_household_id_fkey";
            columns: ["household_id"];
            isOneToOne: false;
            referencedRelation: "households";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "reminder_log_subscription_id_fkey";
            columns: ["subscription_id"];
            isOneToOne: false;
            referencedRelation: "subscriptions";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "reminder_log_user_id_fkey";
            columns: ["user_id"];
            isOneToOne: false;
            referencedRelation: "profiles";
            referencedColumns: ["id"];
          },
        ];
      };
      reminder_settings: {
        Row: {
          document_offsets: number[];
          email_enabled: boolean;
          subscription_offsets: number[];
          updated_at: string;
          user_id: string;
        };
        ComputedFields: never;
        Insert: {
          document_offsets?: number[];
          email_enabled?: boolean;
          subscription_offsets?: number[];
          updated_at?: string;
          user_id: string;
        };
        Update: {
          document_offsets?: number[];
          email_enabled?: boolean;
          subscription_offsets?: number[];
          updated_at?: string;
          user_id?: string;
        };
        Relationships: [
          {
            foreignKeyName: "reminder_settings_user_id_fkey";
            columns: ["user_id"];
            isOneToOne: true;
            referencedRelation: "profiles";
            referencedColumns: ["id"];
          },
        ];
      };
      subscriptions: {
        Row: {
          amount_minor: number;
          billing_cycle: Database["public"]["Enums"]["billing_cycle"];
          category: Database["public"]["Enums"]["subscription_category"];
          created_at: string;
          created_by: string | null;
          currency: string;
          household_id: string;
          id: string;
          is_active: boolean;
          name: string;
          next_renewal_date: string;
          notes: string | null;
          payment_method_label: string | null;
          person_id: string | null;
          reminders_enabled: boolean;
          updated_at: string;
        };
        ComputedFields: never;
        Insert: {
          amount_minor: number;
          billing_cycle: Database["public"]["Enums"]["billing_cycle"];
          category?: Database["public"]["Enums"]["subscription_category"];
          created_at?: string;
          created_by?: string | null;
          currency: string;
          household_id: string;
          id?: string;
          is_active?: boolean;
          name: string;
          next_renewal_date: string;
          notes?: string | null;
          payment_method_label?: string | null;
          person_id?: string | null;
          reminders_enabled?: boolean;
          updated_at?: string;
        };
        Update: {
          amount_minor?: number;
          billing_cycle?: Database["public"]["Enums"]["billing_cycle"];
          category?: Database["public"]["Enums"]["subscription_category"];
          created_at?: string;
          created_by?: string | null;
          currency?: string;
          household_id?: string;
          id?: string;
          is_active?: boolean;
          name?: string;
          next_renewal_date?: string;
          notes?: string | null;
          payment_method_label?: string | null;
          person_id?: string | null;
          reminders_enabled?: boolean;
          updated_at?: string;
        };
        Relationships: [
          {
            foreignKeyName: "subscriptions_created_by_fkey";
            columns: ["created_by"];
            isOneToOne: false;
            referencedRelation: "profiles";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "subscriptions_household_id_fkey";
            columns: ["household_id"];
            isOneToOne: false;
            referencedRelation: "households";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "subscriptions_person_id_household_id_fkey";
            columns: ["person_id", "household_id"];
            isOneToOne: false;
            referencedRelation: "people";
            referencedColumns: ["id", "household_id"];
          },
        ];
      };
    };
    Views: {
      [_ in never]: never;
    };
    Functions: {
      accept_invite: { Args: { p_token: string }; Returns: string };
      change_member_role: {
        Args: {
          p_household_id: string;
          p_role: Database["public"]["Enums"]["household_role"];
          p_user_id: string;
        };
        Returns: undefined;
      };
      claim_reminders: {
        Args: { p_items: Json };
        Returns: {
          attempts: number;
          created_at: string;
          document_id: string | null;
          due_date: string;
          error: string | null;
          household_id: string;
          id: number;
          offset_days: number;
          provider_message_id: string | null;
          sent_at: string | null;
          status: Database["public"]["Enums"]["reminder_status"];
          subject: string | null;
          subscription_id: string | null;
          user_id: string;
        }[];
        SetofOptions: {
          from: "*";
          to: "reminder_log";
          isOneToOne: false;
          isSetofReturn: true;
        };
      };
      create_household: {
        Args: { p_base_currency?: string; p_name: string };
        Returns: string;
      };
      get_invite_preview: {
        Args: { p_token: string };
        Returns: {
          email_hint: string;
          expires_at: string;
          household_name: string;
          invited_by_name: string;
          is_for_me: boolean;
          is_inviter: boolean;
          role: Database["public"]["Enums"]["household_role"];
          status: string;
        }[];
      };
      orphaned_photo_paths: {
        Args: { p_older_than?: string };
        Returns: string[];
      };
      transfer_ownership: {
        Args: { p_household_id: string; p_new_owner_id: string };
        Returns: undefined;
      };
    };
    Enums: {
      billing_cycle: "weekly" | "monthly" | "quarterly" | "yearly";
      document_type:
        | "passport"
        | "national_id"
        | "driving_licence"
        | "residence_permit"
        | "visa"
        | "birth_certificate"
        | "health_card"
        | "insurance_policy"
        | "warranty"
        | "vehicle_tax"
        | "vehicle_mot"
        | "other";
      file_side: "front" | "back" | "other";
      household_role: "viewer" | "member" | "admin" | "owner";
      reminder_status: "pending" | "sent" | "failed" | "skipped";
      subscription_category:
        | "streaming"
        | "music"
        | "software"
        | "cloud_storage"
        | "news"
        | "gaming"
        | "fitness"
        | "utilities"
        | "phone_internet"
        | "insurance"
        | "education"
        | "other";
    };
    CompositeTypes: {
      [_ in never]: never;
    };
  };
};

type DatabaseWithoutInternals = Omit<Database, "__InternalSupabase">;

type DefaultSchema = DatabaseWithoutInternals[Extract<
  keyof Database,
  "public"
>];

export type Tables<
  DefaultSchemaTableNameOrOptions extends
    | keyof (DefaultSchema["Tables"] & DefaultSchema["Views"])
    | { schema: keyof DatabaseWithoutInternals },
  TableName extends (DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals;
  }
    ? keyof (DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"] &
        DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Views"])
    : never) = never,
> = DefaultSchemaTableNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals;
}
  ? (DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"] &
      DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Views"])[TableName] extends {
      Row: infer R;
    }
    ? R
    : never
  : DefaultSchemaTableNameOrOptions extends keyof (DefaultSchema["Tables"] &
        DefaultSchema["Views"])
    ? (DefaultSchema["Tables"] &
        DefaultSchema["Views"])[DefaultSchemaTableNameOrOptions] extends {
        Row: infer R;
      }
      ? R
      : never
    : never;

export type TablesInsert<
  DefaultSchemaTableNameOrOptions extends
    keyof DefaultSchema["Tables"] | { schema: keyof DatabaseWithoutInternals },
  TableName extends (DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals;
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"]
    : never) = never,
> = DefaultSchemaTableNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals;
}
  ? DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"][TableName] extends {
      Insert: infer I;
    }
    ? I
    : never
  : DefaultSchemaTableNameOrOptions extends keyof DefaultSchema["Tables"]
    ? DefaultSchema["Tables"][DefaultSchemaTableNameOrOptions] extends {
        Insert: infer I;
      }
      ? I
      : never
    : never;

export type TablesUpdate<
  DefaultSchemaTableNameOrOptions extends
    keyof DefaultSchema["Tables"] | { schema: keyof DatabaseWithoutInternals },
  TableName extends (DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals;
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"]
    : never) = never,
> = DefaultSchemaTableNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals;
}
  ? DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"][TableName] extends {
      Update: infer U;
    }
    ? U
    : never
  : DefaultSchemaTableNameOrOptions extends keyof DefaultSchema["Tables"]
    ? DefaultSchema["Tables"][DefaultSchemaTableNameOrOptions] extends {
        Update: infer U;
      }
      ? U
      : never
    : never;

export type Enums<
  DefaultSchemaEnumNameOrOptions extends
    keyof DefaultSchema["Enums"] | { schema: keyof DatabaseWithoutInternals },
  EnumName extends (DefaultSchemaEnumNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals;
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaEnumNameOrOptions["schema"]]["Enums"]
    : never) = never,
> = DefaultSchemaEnumNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals;
}
  ? DatabaseWithoutInternals[DefaultSchemaEnumNameOrOptions["schema"]]["Enums"][EnumName]
  : DefaultSchemaEnumNameOrOptions extends keyof DefaultSchema["Enums"]
    ? DefaultSchema["Enums"][DefaultSchemaEnumNameOrOptions]
    : never;

export type CompositeTypes<
  PublicCompositeTypeNameOrOptions extends
    | keyof DefaultSchema["CompositeTypes"]
    | { schema: keyof DatabaseWithoutInternals },
  CompositeTypeName extends (PublicCompositeTypeNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals;
  }
    ? keyof DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions["schema"]]["CompositeTypes"]
    : never) = never,
> = PublicCompositeTypeNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals;
}
  ? DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions["schema"]]["CompositeTypes"][CompositeTypeName]
  : PublicCompositeTypeNameOrOptions extends keyof DefaultSchema["CompositeTypes"]
    ? DefaultSchema["CompositeTypes"][PublicCompositeTypeNameOrOptions]
    : never;

export const Constants = {
  graphql_public: {
    Enums: {},
  },
  public: {
    Enums: {
      billing_cycle: ["weekly", "monthly", "quarterly", "yearly"],
      document_type: [
        "passport",
        "national_id",
        "driving_licence",
        "residence_permit",
        "visa",
        "birth_certificate",
        "health_card",
        "insurance_policy",
        "warranty",
        "vehicle_tax",
        "vehicle_mot",
        "other",
      ],
      file_side: ["front", "back", "other"],
      household_role: ["viewer", "member", "admin", "owner"],
      reminder_status: ["pending", "sent", "failed", "skipped"],
      subscription_category: [
        "streaming",
        "music",
        "software",
        "cloud_storage",
        "news",
        "gaming",
        "fitness",
        "utilities",
        "phone_internet",
        "insurance",
        "education",
        "other",
      ],
    },
  },
} as const;
