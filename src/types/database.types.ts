export type Json =
  | string
  | number
  | boolean
  | null
  | { [key: string]: Json | undefined }
  | Json[]

export type Database = {
  // Allows to automatically instantiate createClient with right options
  // instead of createClient<Database, { PostgrestVersion: 'XX' }>(URL, KEY)
  __InternalSupabase: {
    PostgrestVersion: "14.5"
  }
  public: {
    Tables: {
      ai_chat_usage: {
        Row: {
          count: number
          day: string
          model: string
          user_id: string
        }
        Insert: {
          count?: number
          day: string
          model: string
          user_id: string
        }
        Update: {
          count?: number
          day?: string
          model?: string
          user_id?: string
        }
        Relationships: []
      }
      ai_messages: {
        Row: {
          content: string
          created_at: string
          id: string
          model: string | null
          review_id: string
          role: string
          user_id: string
        }
        Insert: {
          content: string
          created_at?: string
          id?: string
          model?: string | null
          review_id: string
          role: string
          user_id?: string
        }
        Update: {
          content?: string
          created_at?: string
          id?: string
          model?: string | null
          review_id?: string
          role?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "ai_messages_review_id_fkey"
            columns: ["review_id"]
            isOneToOne: false
            referencedRelation: "ai_reviews"
            referencedColumns: ["id"]
          },
        ]
      }
      ai_review_usage: {
        Row: {
          last_at: string
          user_id: string
        }
        Insert: {
          last_at: string
          user_id: string
        }
        Update: {
          last_at?: string
          user_id?: string
        }
        Relationships: []
      }
      ai_reviews: {
        Row: {
          content: string
          created_at: string
          id: string
          included_photos: boolean
          language: string | null
          model: string | null
          period_days: number
          user_id: string
        }
        Insert: {
          content: string
          created_at?: string
          id?: string
          included_photos?: boolean
          language?: string | null
          model?: string | null
          period_days?: number
          user_id?: string
        }
        Update: {
          content?: string
          created_at?: string
          id?: string
          included_photos?: boolean
          language?: string | null
          model?: string | null
          period_days?: number
          user_id?: string
        }
        Relationships: []
      }
      body_measurements: {
        Row: {
          arm_cm: number | null
          calf_cm: number | null
          chest_cm: number | null
          created_at: string
          hips_cm: number | null
          id: string
          measured_on: string
          neck_cm: number | null
          thigh_cm: number | null
          user_id: string
          waist_cm: number | null
        }
        Insert: {
          arm_cm?: number | null
          calf_cm?: number | null
          chest_cm?: number | null
          created_at?: string
          hips_cm?: number | null
          id?: string
          measured_on?: string
          neck_cm?: number | null
          thigh_cm?: number | null
          user_id?: string
          waist_cm?: number | null
        }
        Update: {
          arm_cm?: number | null
          calf_cm?: number | null
          chest_cm?: number | null
          created_at?: string
          hips_cm?: number | null
          id?: string
          measured_on?: string
          neck_cm?: number | null
          thigh_cm?: number | null
          user_id?: string
          waist_cm?: number | null
        }
        Relationships: []
      }
      body_photos: {
        Row: {
          created_at: string
          id: string
          note: string | null
          pose: string | null
          path: string
          taken_at: string
          user_id: string
        }
        Insert: {
          created_at?: string
          id?: string
          note?: string | null
          pose?: string | null
          path: string
          taken_at: string
          user_id?: string
        }
        Update: {
          created_at?: string
          id?: string
          note?: string | null
          pose?: string | null
          path?: string
          taken_at?: string
          user_id?: string
        }
        Relationships: []
      }
      body_weights: {
        Row: {
          created_at: string
          id: string
          measured_on: string
          user_id: string
          weight_kg: number
        }
        Insert: {
          created_at?: string
          id?: string
          measured_on?: string
          user_id?: string
          weight_kg: number
        }
        Update: {
          created_at?: string
          id?: string
          measured_on?: string
          user_id?: string
          weight_kg?: number
        }
        Relationships: []
      }
      cardio_sessions: {
        Row: {
          created_at: string
          distance_m: number | null
          duration_seconds: number
          id: string
          kind: string
          performed_on: string
          source: string
          started_at: string | null
          user_id: string
        }
        Insert: {
          created_at?: string
          distance_m?: number | null
          duration_seconds: number
          id?: string
          kind: string
          performed_on?: string
          source?: string
          started_at?: string | null
          user_id?: string
        }
        Update: {
          created_at?: string
          distance_m?: number | null
          duration_seconds?: number
          id?: string
          kind?: string
          performed_on?: string
          source?: string
          started_at?: string | null
          user_id?: string
        }
        Relationships: []
      }
      custom_exercises: {
        Row: {
          created_at: string
          equipment: string
          id: string
          muscle_group: string
          name: string
          user_id: string
        }
        Insert: {
          created_at?: string
          equipment?: string
          id?: string
          muscle_group: string
          name: string
          user_id?: string
        }
        Update: {
          created_at?: string
          equipment?: string
          id?: string
          muscle_group?: string
          name?: string
          user_id?: string
        }
        Relationships: []
      }
      friendships: {
        Row: {
          addressee_id: string
          created_at: string
          id: string
          requester_id: string
          status: string
        }
        Insert: {
          addressee_id: string
          created_at?: string
          id?: string
          requester_id: string
          status?: string
        }
        Update: {
          addressee_id?: string
          created_at?: string
          id?: string
          requester_id?: string
          status?: string
        }
        Relationships: []
      }
      profiles: {
        Row: {
          birth_year: number | null
          created_at: string
          height_cm: number | null
          is_private: boolean
          sex: string | null
          unit_system: string
          updated_at: string
          user_id: string
          weekly_goal: number
          username: string | null
          weight_kg: number | null
        }
        Insert: {
          birth_year?: number | null
          created_at?: string
          height_cm?: number | null
          is_private?: boolean
          sex?: string | null
          unit_system?: string
          updated_at?: string
          user_id?: string
          username?: string | null
          weekly_goal?: number
          weight_kg?: number | null
        }
        Update: {
          birth_year?: number | null
          created_at?: string
          height_cm?: number | null
          is_private?: boolean
          sex?: string | null
          unit_system?: string
          updated_at?: string
          user_id?: string
          username?: string | null
          weekly_goal?: number
          weight_kg?: number | null
        }
        Relationships: []
      }
      session_exercises: {
        Row: {
          created_at: string
          id: string
          muscle_group: string
          name: string
          notes: string | null
          position: number
          session_id: string
          target_reps: number
          target_sets: number
          target_weight: number | null
          user_id: string
          workout_exercise_id: string | null
        }
        Insert: {
          created_at?: string
          id?: string
          muscle_group: string
          name: string
          notes?: string | null
          position: number
          session_id: string
          target_reps: number
          target_sets: number
          target_weight?: number | null
          user_id?: string
          workout_exercise_id?: string | null
        }
        Update: {
          created_at?: string
          id?: string
          muscle_group?: string
          name?: string
          notes?: string | null
          position?: number
          session_id?: string
          target_reps?: number
          target_sets?: number
          target_weight?: number | null
          user_id?: string
          workout_exercise_id?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "session_exercises_session_id_fkey"
            columns: ["session_id"]
            isOneToOne: false
            referencedRelation: "workout_sessions"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "session_exercises_workout_exercise_id_fkey"
            columns: ["workout_exercise_id"]
            isOneToOne: false
            referencedRelation: "workout_exercises"
            referencedColumns: ["id"]
          },
        ]
      }
      session_sets: {
        Row: {
          completed_at: string
          id: string
          is_warmup: boolean
          reps: number
          rpe: number | null
          session_exercise_id: string
          set_number: number
          user_id: string
          weight: number
        }
        Insert: {
          completed_at: string
          id?: string
          is_warmup?: boolean
          reps: number
          rpe?: number | null
          session_exercise_id: string
          set_number: number
          user_id?: string
          weight: number
        }
        Update: {
          completed_at?: string
          id?: string
          is_warmup?: boolean
          reps?: number
          rpe?: number | null
          session_exercise_id?: string
          set_number?: number
          user_id?: string
          weight?: number
        }
        Relationships: [
          {
            foreignKeyName: "session_sets_session_exercise_id_fkey"
            columns: ["session_exercise_id"]
            isOneToOne: false
            referencedRelation: "session_exercises"
            referencedColumns: ["id"]
          },
        ]
      }
      workout_exercises: {
        Row: {
          created_at: string
          id: string
          muscle_group: string
          name: string
          position: number
          rest_seconds: number | null
          target_reps: number
          target_sets: number
          target_weight: number | null
          workout_id: string
        }
        Insert: {
          created_at?: string
          id?: string
          muscle_group: string
          name: string
          position?: number
          rest_seconds?: number | null
          target_reps: number
          target_sets: number
          target_weight?: number | null
          workout_id?: string
        }
        Update: {
          created_at?: string
          id?: string
          muscle_group?: string
          name?: string
          position?: number
          rest_seconds?: number | null
          target_reps?: number
          target_sets?: number
          target_weight?: number | null
          workout_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "workout_exercises_workout_id_fkey"
            columns: ["workout_id"]
            isOneToOne: false
            referencedRelation: "workouts"
            referencedColumns: ["id"]
          },
        ]
      }
      workout_sessions: {
        Row: {
          created_at: string
          finished_at: string
          id: string
          started_at: string
          user_id: string
          workout_id: string | null
          workout_name: string
        }
        Insert: {
          created_at?: string
          finished_at: string
          id?: string
          started_at: string
          user_id?: string
          workout_id?: string | null
          workout_name: string
        }
        Update: {
          created_at?: string
          finished_at?: string
          id?: string
          started_at?: string
          user_id?: string
          workout_id?: string | null
          workout_name?: string
        }
        Relationships: [
          {
            foreignKeyName: "workout_sessions_workout_id_fkey"
            columns: ["workout_id"]
            isOneToOne: false
            referencedRelation: "workouts"
            referencedColumns: ["id"]
          },
        ]
      }
      workouts: {
        Row: {
          created_at: string
          estimated_time: number | null
          id: string
          muscle_groups: string[]
          name: string | null
          position: number
          user_id: string
        }
        Insert: {
          created_at?: string
          estimated_time?: number | null
          id?: string
          muscle_groups?: string[]
          name?: string | null
          position?: number
          user_id: string
        }
        Update: {
          created_at?: string
          estimated_time?: number | null
          id?: string
          muscle_groups?: string[]
          name?: string | null
          position?: number
          user_id?: string
        }
        Relationships: []
      }
    }
    Views: {
      [_ in never]: never
    }
    Functions: {
      delete_account: { Args: never; Returns: undefined }
      save_workout_template: {
        Args: {
          p_estimated_time?: number | null
          p_exercises: Json
          p_muscle_groups?: string[]
          p_name: string
          p_workout_id: string | null
        }
        Returns: string
      }
      weekly_leaderboard: {
        Args: { p_week_start: string }
        Returns: {
          is_me: boolean
          user_id: string
          username: string | null
          volume: number
          workouts: number
        }[]
      }
      challenge_scoreboard: { Args: { p_id: string }; Returns: Json }
      create_challenge: {
        Args: {
          p_days: number
          p_invitees: string[]
          p_metrics: string[]
          p_name: string
        }
        Returns: string
      }
      join_challenge: { Args: { p_id: string }; Returns: undefined }
      leave_challenge: { Args: { p_id: string }; Returns: undefined }
      delete_challenge: { Args: { p_id: string }; Returns: undefined }
      challenge_medals: { Args: { p_user: string }; Returns: Json }
      friend_feed: { Args: { p_before?: string }; Returns: Json }
      toggle_reaction: {
        Args: { p_emoji: string; p_event: string; p_owner: string; p_type: string }
        Returns: boolean
      }
      register_push_token: {
        Args: { p_locale: string; p_token: string }
        Returns: undefined
      }
      unregister_push_token: { Args: { p_token: string }; Returns: undefined }
      nudge_friend: { Args: { p_friend: string }; Returns: boolean }
      duel_record: { Args: { p_friend: string }; Returns: Json }
      list_challenges: { Args: never; Returns: Json }
      respond_challenge_invite: {
        Args: { p_accept: boolean; p_id: string }
        Returns: undefined
      }
      friend_workouts: { Args: { p_friend: string }; Returns: Json }
      friend_sessions: {
        Args: { p_friend: string; p_limit?: number }
        Returns: Json
      }
      list_friendships: {
        Args: never
        Returns: {
          direction: string
          friendship_id: string
          last_workout_at: string | null
          status: string
          user_id: string
          username: string
        }[]
      }
      remove_friendship: { Args: { p_other: string }; Returns: undefined }
      respond_friend_request: {
        Args: { p_accept: boolean; p_id: string }
        Returns: undefined
      }
      send_friend_request: { Args: { p_username: string }; Returns: string }
      search_profiles: {
        Args: { p_query: string }
        Returns: { user_id: string; username: string }[]
      }
      set_username: { Args: { p_username: string }; Returns: undefined }
      save_workout_session: {
        Args: {
          p_exercises: Json
          p_finished_at: string
          p_session_id: string
          p_started_at: string
          p_workout_id: string | null
          p_workout_name: string
        }
        Returns: string
      }
      update_workout_session: {
        Args: { p_exercises: Json; p_session_id: string }
        Returns: string
      }
    }
    Enums: {
      [_ in never]: never
    }
    CompositeTypes: {
      [_ in never]: never
    }
  }
}

type DatabaseWithoutInternals = Omit<Database, "__InternalSupabase">

type DefaultSchema = DatabaseWithoutInternals[Extract<keyof Database, "public">]

export type Tables<
  DefaultSchemaTableNameOrOptions extends
    | keyof (DefaultSchema["Tables"] & DefaultSchema["Views"])
    | { schema: keyof DatabaseWithoutInternals },
  TableName extends (DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof (DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"] &
        DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Views"])
    : never) = never,
> = DefaultSchemaTableNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? (DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"] &
      DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Views"])[TableName] extends {
      Row: infer R
    }
    ? R
    : never
  : DefaultSchemaTableNameOrOptions extends keyof (DefaultSchema["Tables"] &
        DefaultSchema["Views"])
    ? (DefaultSchema["Tables"] &
        DefaultSchema["Views"])[DefaultSchemaTableNameOrOptions] extends {
        Row: infer R
      }
      ? R
      : never
    : never

export type TablesInsert<
  DefaultSchemaTableNameOrOptions extends
    | keyof DefaultSchema["Tables"]
    | { schema: keyof DatabaseWithoutInternals },
  TableName extends (DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"]
    : never) = never,
> = DefaultSchemaTableNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"][TableName] extends {
      Insert: infer I
    }
    ? I
    : never
  : DefaultSchemaTableNameOrOptions extends keyof DefaultSchema["Tables"]
    ? DefaultSchema["Tables"][DefaultSchemaTableNameOrOptions] extends {
        Insert: infer I
      }
      ? I
      : never
    : never

export type TablesUpdate<
  DefaultSchemaTableNameOrOptions extends
    | keyof DefaultSchema["Tables"]
    | { schema: keyof DatabaseWithoutInternals },
  TableName extends (DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"]
    : never) = never,
> = DefaultSchemaTableNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"][TableName] extends {
      Update: infer U
    }
    ? U
    : never
  : DefaultSchemaTableNameOrOptions extends keyof DefaultSchema["Tables"]
    ? DefaultSchema["Tables"][DefaultSchemaTableNameOrOptions] extends {
        Update: infer U
      }
      ? U
      : never
    : never

export type Enums<
  DefaultSchemaEnumNameOrOptions extends
    | keyof DefaultSchema["Enums"]
    | { schema: keyof DatabaseWithoutInternals },
  EnumName extends (DefaultSchemaEnumNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaEnumNameOrOptions["schema"]]["Enums"]
    : never) = never,
> = DefaultSchemaEnumNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? DatabaseWithoutInternals[DefaultSchemaEnumNameOrOptions["schema"]]["Enums"][EnumName]
  : DefaultSchemaEnumNameOrOptions extends keyof DefaultSchema["Enums"]
    ? DefaultSchema["Enums"][DefaultSchemaEnumNameOrOptions]
    : never

export type CompositeTypes<
  PublicCompositeTypeNameOrOptions extends
    | keyof DefaultSchema["CompositeTypes"]
    | { schema: keyof DatabaseWithoutInternals },
  CompositeTypeName extends (PublicCompositeTypeNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions["schema"]]["CompositeTypes"]
    : never) = never,
> = PublicCompositeTypeNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions["schema"]]["CompositeTypes"][CompositeTypeName]
  : PublicCompositeTypeNameOrOptions extends keyof DefaultSchema["CompositeTypes"]
    ? DefaultSchema["CompositeTypes"][PublicCompositeTypeNameOrOptions]
    : never

export const Constants = {
  public: {
    Enums: {},
  },
} as const
