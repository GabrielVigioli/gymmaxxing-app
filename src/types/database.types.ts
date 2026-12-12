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
    PostgrestVersion: "14.17"
  }
  public: {
    Tables: {
      ai_reports: {
        Row: {
          content: string
          created_at: string
          id: string
          kind: string
          user_id: string
        }
        Insert: {
          content: string
          created_at?: string
          id?: string
          kind: string
          user_id?: string
        }
        Update: {
          content?: string
          created_at?: string
          id?: string
          kind?: string
          user_id?: string
        }
        Relationships: []
      }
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
          structured: Json | null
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
          structured?: Json | null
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
          structured?: Json | null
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
          path: string
          pose: string | null
          taken_at: string
          user_id: string
        }
        Insert: {
          created_at?: string
          id?: string
          note?: string | null
          path: string
          pose?: string | null
          taken_at: string
          user_id?: string
        }
        Update: {
          created_at?: string
          id?: string
          note?: string | null
          path?: string
          pose?: string | null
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
      challenge_participants: {
        Row: {
          challenge_id: string
          created_at: string
          status: string
          user_id: string
        }
        Insert: {
          challenge_id: string
          created_at?: string
          status: string
          user_id: string
        }
        Update: {
          challenge_id?: string
          created_at?: string
          status?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "challenge_participants_challenge_id_fkey"
            columns: ["challenge_id"]
            isOneToOne: false
            referencedRelation: "challenges"
            referencedColumns: ["id"]
          },
        ]
      }
      challenge_results: {
        Row: {
          challenge_id: string
          place: number
          user_id: string
        }
        Insert: {
          challenge_id: string
          place: number
          user_id: string
        }
        Update: {
          challenge_id?: string
          place?: number
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "challenge_results_challenge_id_fkey"
            columns: ["challenge_id"]
            isOneToOne: false
            referencedRelation: "challenges"
            referencedColumns: ["id"]
          },
        ]
      }
      challenges: {
        Row: {
          created_at: string
          creator_id: string
          ends_at: string
          finalized_at: string | null
          id: string
          leader_ids: string[] | null
          metrics: string[]
          name: string
          starts_at: string
        }
        Insert: {
          created_at?: string
          creator_id: string
          ends_at: string
          finalized_at?: string | null
          id?: string
          leader_ids?: string[] | null
          metrics: string[]
          name: string
          starts_at?: string
        }
        Update: {
          created_at?: string
          creator_id?: string
          ends_at?: string
          finalized_at?: string | null
          id?: string
          leader_ids?: string[] | null
          metrics?: string[]
          name?: string
          starts_at?: string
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
      feed_reactions: {
        Row: {
          created_at: string
          emoji: string
          event_id: string
          event_type: string
          owner_id: string
          user_id: string
        }
        Insert: {
          created_at?: string
          emoji: string
          event_id: string
          event_type: string
          owner_id: string
          user_id: string
        }
        Update: {
          created_at?: string
          emoji?: string
          event_id?: string
          event_type?: string
          owner_id?: string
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
      notifications: {
        Row: {
          checked: boolean
          created_at: string
          data: Json
          dedupe_key: string
          id: number
          kind: string
          request_id: number | null
          tokens: string[] | null
          user_id: string
        }
        Insert: {
          checked?: boolean
          created_at?: string
          data?: Json
          dedupe_key: string
          id?: never
          kind: string
          request_id?: number | null
          tokens?: string[] | null
          user_id: string
        }
        Update: {
          checked?: boolean
          created_at?: string
          data?: Json
          dedupe_key?: string
          id?: never
          kind?: string
          request_id?: number | null
          tokens?: string[] | null
          user_id?: string
        }
        Relationships: []
      }
      profiles: {
        Row: {
          birth_year: number | null
          created_at: string
          equipment: string | null
          experience: string | null
          height_cm: number | null
          injuries: string | null
          is_private: boolean
          sex: string | null
          training_goals: string[] | null
          unit_system: string
          updated_at: string
          user_id: string
          username: string | null
          weekly_goal: number
          weight_kg: number | null
        }
        Insert: {
          birth_year?: number | null
          created_at?: string
          equipment?: string | null
          experience?: string | null
          height_cm?: number | null
          injuries?: string | null
          is_private?: boolean
          sex?: string | null
          training_goals?: string[] | null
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
          equipment?: string | null
          experience?: string | null
          height_cm?: number | null
          injuries?: string | null
          is_private?: boolean
          sex?: string | null
          training_goals?: string[] | null
          unit_system?: string
          updated_at?: string
          user_id?: string
          username?: string | null
          weekly_goal?: number
          weight_kg?: number | null
        }
        Relationships: []
      }
      push_tokens: {
        Row: {
          locale: string
          token: string
          updated_at: string
          user_id: string
        }
        Insert: {
          locale?: string
          token: string
          updated_at?: string
          user_id: string
        }
        Update: {
          locale?: string
          token?: string
          updated_at?: string
          user_id?: string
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
      session_reviews: {
        Row: {
          created_at: string
          language: string | null
          model: string | null
          review: Json | null
          session_id: string
          user_id: string
        }
        Insert: {
          created_at?: string
          language?: string | null
          model?: string | null
          review?: Json | null
          session_id: string
          user_id: string
        }
        Update: {
          created_at?: string
          language?: string | null
          model?: string | null
          review?: Json | null
          session_id?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "session_reviews_session_id_fkey"
            columns: ["session_id"]
            isOneToOne: true
            referencedRelation: "workout_sessions"
            referencedColumns: ["id"]
          },
        ]
      }
      session_sets: {
        Row: {
          completed_at: string
          flag: string | null
          flag_reps: number | null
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
          flag?: string | null
          flag_reps?: number | null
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
          flag?: string | null
          flag_reps?: number | null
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
          feeling: number | null
          finished_at: string
          id: string
          notes: string | null
          started_at: string
          user_id: string
          workout_id: string | null
          workout_name: string
        }
        Insert: {
          created_at?: string
          feeling?: number | null
          finished_at: string
          id?: string
          notes?: string | null
          started_at: string
          user_id?: string
          workout_id?: string | null
          workout_name: string
        }
        Update: {
          created_at?: string
          feeling?: number | null
          finished_at?: string
          id?: string
          notes?: string | null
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
      ai_best_sets: {
        Args: { p_user_id: string }
        Returns: {
          completed_at: string
          e1rm: number
          max_reps: number
          name: string
          reps: number
          weight: number
        }[]
      }
      are_friends: { Args: { a: string; b: string }; Returns: boolean }
      challenge_discoverable: {
        Args: { p_challenge: string; p_user: string }
        Returns: boolean
      }
      challenge_medals: { Args: { p_user: string }; Returns: Json }
      challenge_metric_score: {
        Args: { p_from: string; p_metric: string; p_to: string; p_user: string }
        Returns: number
      }
      challenge_scoreboard: { Args: { p_id: string }; Returns: Json }
      challenge_standings: {
        Args: { p_id: string }
        Returns: {
          place: number
          pts: number
          user_id: string
        }[]
      }
      claim_ai_chat_slot: {
        Args: { p_limit: number; p_model: string; p_user_id: string }
        Returns: boolean
      }
      claim_ai_review_slot: { Args: { p_user_id: string }; Returns: string }
      create_challenge: {
        Args: {
          p_days: number
          p_invitees: string[]
          p_metrics: string[]
          p_name: string
        }
        Returns: string
      }
      delete_account: { Args: never; Returns: undefined }
      delete_challenge: { Args: { p_id: string }; Returns: undefined }
      duel_record: { Args: { p_friend: string }; Returns: Json }
      finalize_challenge: { Args: { p_id: string }; Returns: undefined }
      friend_feed: { Args: { p_before?: string }; Returns: Json }
      friend_sessions: {
        Args: { p_friend: string; p_limit?: number }
        Returns: Json
      }
      friend_workouts: { Args: { p_friend: string }; Returns: Json }
      join_challenge: { Args: { p_id: string }; Returns: undefined }
      leave_challenge: { Args: { p_id: string }; Returns: undefined }
      list_challenges: { Args: never; Returns: Json }
      list_friendships: {
        Args: never
        Returns: {
          direction: string
          friendship_id: string
          last_workout_at: string
          status: string
          user_id: string
          username: string
        }[]
      }
      notify: {
        Args: { p_data: Json; p_key: string; p_kind: string; p_user: string }
        Returns: undefined
      }
      nudge_friend: { Args: { p_friend: string }; Returns: boolean }
      push_text: {
        Args: { p_data: Json; p_kind: string; p_locale: string }
        Returns: Json
      }
      register_push_token: {
        Args: { p_locale: string; p_token: string }
        Returns: undefined
      }
      release_ai_chat_slot: {
        Args: { p_model: string; p_user_id: string }
        Returns: undefined
      }
      remove_friendship: { Args: { p_other: string }; Returns: undefined }
      respond_challenge_invite: {
        Args: { p_accept: boolean; p_id: string }
        Returns: undefined
      }
      respond_friend_request: {
        Args: { p_accept: boolean; p_id: string }
        Returns: undefined
      }
      run_social_jobs: { Args: never; Returns: undefined }
      save_workout_session: {
        Args: {
          p_exercises: Json
          p_feeling?: number | null
          p_finished_at: string
          p_notes?: string | null
          p_session_id: string
          p_started_at: string
          p_workout_id: string | null
          p_workout_name: string
        }
        Returns: string
      }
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
      search_profiles: {
        Args: { p_query: string }
        Returns: {
          user_id: string
          username: string
        }[]
      }
      send_friend_request: { Args: { p_username: string }; Returns: string }
      set_username: { Args: { p_username: string }; Returns: undefined }
      toggle_reaction: {
        Args: {
          p_emoji: string
          p_event: string
          p_owner: string
          p_type: string
        }
        Returns: boolean
      }
      unregister_push_token: { Args: { p_token: string }; Returns: undefined }
      update_workout_session: {
        Args: { p_exercises: Json; p_session_id: string }
        Returns: string
      }
      weekly_leaderboard: {
        Args: { p_week_start: string }
        Returns: {
          is_me: boolean
          user_id: string
          username: string
          volume: number
          workouts: number
        }[]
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
