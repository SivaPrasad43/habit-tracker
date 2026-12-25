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
      easier_days: {
        Row: {
          created_at: string;
          day: string;
          user_id: string;
        };
        ComputedFields: never;
        Insert: {
          created_at?: string;
          day: string;
          user_id?: string;
        };
        Update: {
          created_at?: string;
          day?: string;
          user_id?: string;
        };
        Relationships: [
          {
            foreignKeyName: "easier_days_user_id_fkey";
            columns: ["user_id"];
            isOneToOne: false;
            referencedRelation: "profiles";
            referencedColumns: ["id"];
          },
        ];
      };
      habit_logs: {
        Row: {
          effort: number | null;
          feeling: string | null;
          habit_id: string;
          log_date: string;
          logged_at: string;
          note: string | null;
          status: Database["public"]["Enums"]["log_status"];
          user_id: string;
        };
        ComputedFields: never;
        Insert: {
          effort?: number | null;
          feeling?: string | null;
          habit_id: string;
          log_date: string;
          logged_at?: string;
          note?: string | null;
          status: Database["public"]["Enums"]["log_status"];
          user_id?: string;
        };
        Update: {
          effort?: number | null;
          feeling?: string | null;
          habit_id?: string;
          log_date?: string;
          logged_at?: string;
          note?: string | null;
          status?: Database["public"]["Enums"]["log_status"];
          user_id?: string;
        };
        Relationships: [
          {
            foreignKeyName: "habit_logs_habit_id_user_id_fkey";
            columns: ["habit_id", "user_id"];
            isOneToOne: false;
            referencedRelation: "habits";
            referencedColumns: ["id", "user_id"];
          },
        ];
      };
      habit_reminders: {
        Row: {
          habit_id: string;
          next_run_at: string;
          remind_at: string;
          user_id: string;
        };
        ComputedFields: never;
        Insert: {
          habit_id: string;
          next_run_at: string;
          remind_at: string;
          user_id?: string;
        };
        Update: {
          habit_id?: string;
          next_run_at?: string;
          remind_at?: string;
          user_id?: string;
        };
        Relationships: [
          {
            foreignKeyName: "habit_reminders_habit_id_user_id_fkey";
            columns: ["habit_id", "user_id"];
            isOneToOne: false;
            referencedRelation: "habits";
            referencedColumns: ["id", "user_id"];
          },
        ];
      };
      habit_schedules: {
        Row: {
          active_days: number;
          effective_from: string;
          effective_to: string | null;
          habit_id: string;
          user_id: string;
        };
        ComputedFields: never;
        Insert: {
          active_days: number;
          effective_from: string;
          effective_to?: string | null;
          habit_id: string;
          user_id?: string;
        };
        Update: {
          active_days?: number;
          effective_from?: string;
          effective_to?: string | null;
          habit_id?: string;
          user_id?: string;
        };
        Relationships: [
          {
            foreignKeyName: "habit_schedules_habit_id_user_id_fkey";
            columns: ["habit_id", "user_id"];
            isOneToOne: false;
            referencedRelation: "habits";
            referencedColumns: ["id", "user_id"];
          },
        ];
      };
      habits: {
        Row: {
          archived_on: string | null;
          category: Database["public"]["Enums"]["habit_category"];
          created_at: string;
          day_window: Database["public"]["Enums"]["day_window"];
          easier_label: string | null;
          icon: string;
          id: string;
          name: string;
          room: string | null;
          sort_order: number;
          target_label: string;
          updated_at: string;
          user_id: string;
        };
        ComputedFields: never;
        Insert: {
          archived_on?: string | null;
          category: Database["public"]["Enums"]["habit_category"];
          created_at?: string;
          day_window: Database["public"]["Enums"]["day_window"];
          easier_label?: string | null;
          icon?: string;
          id?: string;
          name: string;
          room?: string | null;
          sort_order?: number;
          target_label: string;
          updated_at?: string;
          user_id?: string;
        };
        Update: {
          archived_on?: string | null;
          category?: Database["public"]["Enums"]["habit_category"];
          created_at?: string;
          day_window?: Database["public"]["Enums"]["day_window"];
          easier_label?: string | null;
          icon?: string;
          id?: string;
          name?: string;
          room?: string | null;
          sort_order?: number;
          target_label?: string;
          updated_at?: string;
          user_id?: string;
        };
        Relationships: [
          {
            foreignKeyName: "habits_user_id_fkey";
            columns: ["user_id"];
            isOneToOne: false;
            referencedRelation: "profiles";
            referencedColumns: ["id"];
          },
        ];
      };
      journeys: {
        Row: {
          completed_on: string | null;
          created_at: string;
          id: string;
          started_on: string;
          user_id: string;
        };
        ComputedFields: never;
        Insert: {
          completed_on?: string | null;
          created_at?: string;
          id?: string;
          started_on: string;
          user_id: string;
        };
        Update: {
          completed_on?: string | null;
          created_at?: string;
          id?: string;
          started_on?: string;
          user_id?: string;
        };
        Relationships: [
          {
            foreignKeyName: "journeys_user_id_fkey";
            columns: ["user_id"];
            isOneToOne: false;
            referencedRelation: "profiles";
            referencedColumns: ["id"];
          },
        ];
      };
      profiles: {
        Row: {
          avatar_url: string | null;
          created_at: string;
          display_name: string;
          id: string;
          timezone: string | null;
          updated_at: string;
        };
        ComputedFields: never;
        Insert: {
          avatar_url?: string | null;
          created_at?: string;
          display_name?: string;
          id: string;
          timezone?: string | null;
          updated_at?: string;
        };
        Update: {
          avatar_url?: string | null;
          created_at?: string;
          display_name?: string;
          id?: string;
          timezone?: string | null;
          updated_at?: string;
        };
        Relationships: [];
      };
      push_subscriptions: {
        Row: {
          auth: string;
          created_at: string;
          endpoint: string;
          p256dh: string;
          user_id: string;
        };
        ComputedFields: never;
        Insert: {
          auth: string;
          created_at?: string;
          endpoint: string;
          p256dh: string;
          user_id?: string;
        };
        Update: {
          auth?: string;
          created_at?: string;
          endpoint?: string;
          p256dh?: string;
          user_id?: string;
        };
        Relationships: [
          {
            foreignKeyName: "push_subscriptions_user_id_fkey";
            columns: ["user_id"];
            isOneToOne: false;
            referencedRelation: "profiles";
            referencedColumns: ["id"];
          },
        ];
      };
      travel_periods: {
        Row: {
          created_at: string;
          end_date: string;
          id: string;
          start_date: string;
          user_id: string;
        };
        ComputedFields: never;
        Insert: {
          created_at?: string;
          end_date: string;
          id?: string;
          start_date: string;
          user_id?: string;
        };
        Update: {
          created_at?: string;
          end_date?: string;
          id?: string;
          start_date?: string;
          user_id?: string;
        };
        Relationships: [
          {
            foreignKeyName: "travel_periods_user_id_fkey";
            columns: ["user_id"];
            isOneToOne: false;
            referencedRelation: "profiles";
            referencedColumns: ["id"];
          },
        ];
      };
      user_badges: {
        Row: {
          badge_key: Database["public"]["Enums"]["badge_key"];
          earned_on: string;
          user_id: string;
        };
        ComputedFields: never;
        Insert: {
          badge_key: Database["public"]["Enums"]["badge_key"];
          earned_on: string;
          user_id: string;
        };
        Update: {
          badge_key?: Database["public"]["Enums"]["badge_key"];
          earned_on?: string;
          user_id?: string;
        };
        Relationships: [
          {
            foreignKeyName: "user_badges_user_id_fkey";
            columns: ["user_id"];
            isOneToOne: false;
            referencedRelation: "profiles";
            referencedColumns: ["id"];
          },
        ];
      };
    };
    Views: {
      [_ in never]: never;
    };
    Functions: {
      archive_habit: { Args: { p_habit_id: string }; Returns: undefined };
      claim_due_reminders: {
        Args: { p_token: string };
        Returns: {
          devices: Json;
          habits: Json;
          is_easier_day: boolean;
        }[];
      };
      get_category_stats: {
        Args: { p_from: string; p_to: string };
        Returns: {
          category: Database["public"]["Enums"]["habit_category"];
          done: number;
          easier: number;
          quiet: number;
        }[];
      };
      get_day_summaries: {
        Args: { p_from: string; p_to: string };
        Returns: {
          day: string;
          done: number;
          easier: number;
          is_easier_day: boolean;
          is_travel: boolean;
          quiet: number;
          scheduled: number;
        }[];
      };
      get_habit_entries: {
        Args: { p_from: string; p_habit_id?: string; p_to: string };
        Returns: {
          day: string;
          effort: number;
          feeling: string;
          habit_id: string;
          is_quiet: boolean;
          logged_at: string;
          note: string;
          status: Database["public"]["Enums"]["log_status"];
        }[];
      };
      get_habit_stats: {
        Args: { p_habit_id: string };
        Returns: {
          active_days: number;
          best_run: number;
          easier_days: number;
        }[];
      };
      get_habit_weekdays: {
        Args: { p_from: string; p_to: string };
        Returns: {
          done: number;
          easier: number;
          habit_id: string;
          quiet: number;
          weekday: number;
        }[];
      };
      get_habits_for_day: {
        Args: { p_day: string };
        Returns: {
          category: Database["public"]["Enums"]["habit_category"];
          day_window: Database["public"]["Enums"]["day_window"];
          easier_label: string;
          effort: number;
          feeling: string;
          habit_id: string;
          icon: string;
          logged_at: string;
          name: string;
          note: string;
          room: string;
          status: Database["public"]["Enums"]["log_status"];
          target_label: string;
        }[];
      };
      get_journey_progress: {
        Args: Record<PropertyKey, never>;
        Returns: {
          active_days: number;
          is_complete: boolean;
          journey_days: number;
        }[];
      };
      get_usual_log_times: {
        Args: { p_from: string; p_to: string };
        Returns: {
          habit_id: string;
          logs: number;
          usual_minute: number;
        }[];
      };
      restore_habit: { Args: { p_habit_id: string }; Returns: undefined };
      save_habit: {
        Args: {
          p_active_days: number;
          p_category: Database["public"]["Enums"]["habit_category"];
          p_day_window: Database["public"]["Enums"]["day_window"];
          p_easier_label?: string;
          p_habit_id?: string;
          p_icon?: string;
          p_name: string;
          p_remind_at?: string;
          p_room?: string;
          p_target_label: string;
        };
        Returns: string;
      };
      save_push_subscription: {
        Args: { p_auth: string; p_endpoint: string; p_p256dh: string };
        Returns: undefined;
      };
    };
    Enums: {
      badge_key:
        | "seven_day_fire"
        | "twenty_one_day_save"
        | "easier_grace"
        | "thirty_day_hero"
        | "travel_pro"
        | "sixty_day_peak";
      day_window: "morning" | "evening";
      habit_category: "health" | "mind" | "focus" | "body";
      log_status: "done" | "easier";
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
  public: {
    Enums: {
      badge_key: [
        "seven_day_fire",
        "twenty_one_day_save",
        "easier_grace",
        "thirty_day_hero",
        "travel_pro",
        "sixty_day_peak",
      ],
      day_window: ["morning", "evening"],
      habit_category: ["health", "mind", "focus", "body"],
      log_status: ["done", "easier"],
    },
  },
} as const;
