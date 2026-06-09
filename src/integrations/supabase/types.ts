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
      appointments: {
        Row: {
          created_at: string | null
          date: string
          id: string
          location: string
          status: string
          time: string
          updated_at: string | null
          user_id: string
        }
        Insert: {
          created_at?: string | null
          date: string
          id?: string
          location: string
          status?: string
          time: string
          updated_at?: string | null
          user_id: string
        }
        Update: {
          created_at?: string | null
          date?: string
          id?: string
          location?: string
          status?: string
          time?: string
          updated_at?: string | null
          user_id?: string
        }
        Relationships: []
      }
      blood_donation_camps: {
        Row: {
          contact_number: string
          created_at: string | null
          date: string
          description: string
          end_time: string
          id: string
          location: string
          name: string
          organizer: string
          requirements: string | null
          start_time: string
          status: string
          updated_at: string | null
          user_id: string
        }
        Insert: {
          contact_number: string
          created_at?: string | null
          date: string
          description: string
          end_time: string
          id?: string
          location: string
          name: string
          organizer: string
          requirements?: string | null
          start_time: string
          status?: string
          updated_at?: string | null
          user_id: string
        }
        Update: {
          contact_number?: string
          created_at?: string | null
          date?: string
          description?: string
          end_time?: string
          id?: string
          location?: string
          name?: string
          organizer?: string
          requirements?: string | null
          start_time?: string
          status?: string
          updated_at?: string | null
          user_id?: string
        }
        Relationships: []
      }
      blood_requests: {
        Row: {
          additional_info: string | null
          blood_type: string
          contact_number: string
          created_at: string | null
          full_name: string
          hospital: string
          id: string
          status: string
          units_needed: number
          updated_at: string | null
          urgency: string
          user_id: string
        }
        Insert: {
          additional_info?: string | null
          blood_type: string
          contact_number: string
          created_at?: string | null
          full_name: string
          hospital: string
          id?: string
          status?: string
          units_needed: number
          updated_at?: string | null
          urgency: string
          user_id: string
        }
        Update: {
          additional_info?: string | null
          blood_type?: string
          contact_number?: string
          created_at?: string | null
          full_name?: string
          hospital?: string
          id?: string
          status?: string
          units_needed?: number
          updated_at?: string | null
          urgency?: string
          user_id?: string
        }
        Relationships: []
      }
      feedback: {
        Row: {
          category: string
          created_at: string
          email: string
          id: string
          message: string
          name: string
          subject: string
          user_id: string | null
        }
        Insert: {
          category: string
          created_at?: string
          email: string
          id?: string
          message: string
          name: string
          subject: string
          user_id?: string | null
        }
        Update: {
          category?: string
          created_at?: string
          email?: string
          id?: string
          message?: string
          name?: string
          subject?: string
          user_id?: string | null
        }
        Relationships: []
      }
      profiles: {
        Row: {
          blood_type: string | null
          created_at: string | null
          date_of_birth: string | null
          email: string | null
          emergency_contact: string | null
          emergency_contact_name: string | null
          full_name: string | null
          height: string | null
          id: string
          medical_info: string | null
          phone_number: string | null
          updated_at: string | null
          weight: string | null
        }
        Insert: {
          blood_type?: string | null
          created_at?: string | null
          date_of_birth?: string | null
          email?: string | null
          emergency_contact?: string | null
          emergency_contact_name?: string | null
          full_name?: string | null
          height?: string | null
          id: string
          medical_info?: string | null
          phone_number?: string | null
          updated_at?: string | null
          weight?: string | null
        }
        Update: {
          blood_type?: string | null
          created_at?: string | null
          date_of_birth?: string | null
          email?: string | null
          emergency_contact?: string | null
          emergency_contact_name?: string | null
          full_name?: string | null
          height?: string | null
          id?: string
          medical_info?: string | null
          phone_number?: string | null
          updated_at?: string | null
          weight?: string | null
        }
        Relationships: []
      }
      donors: {
        Row: {
          id: string
          user_id: string
          blood_type: string
          city: string
          state: string
          is_available: boolean
          last_donation_date: string | null
          donation_count: number
          contact_email: string | null
          contact_phone: string | null
          created_at: string
        }
        Insert: {
          id?: string
          user_id: string
          blood_type: string
          city: string
          state: string
          is_available?: boolean
          last_donation_date?: string | null
          donation_count?: number
          contact_email?: string | null
          contact_phone?: string | null
          created_at?: string
        }
        Update: {
          id?: string
          user_id?: string
          blood_type?: string
          city?: string
          state?: string
          is_available?: boolean
          last_donation_date?: string | null
          donation_count?: number
          contact_email?: string | null
          contact_phone?: string | null
          created_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "donors_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: true
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          }
        ]
      }
      blood_inventory: {
        Row: {
          id: string
          blood_type: string
          units_available: number
          last_updated: string
        }
        Insert: {
          id?: string
          blood_type: string
          units_available?: number
          last_updated?: string
        }
        Update: {
          id?: string
          blood_type?: string
          units_available?: number
          last_updated?: string
        }
        Relationships: []
      }
      testimonials: {
        Row: {
          id: string
          quote: string
          name: string
          role: string
          avatar_url: string
          created_at: string | null
        }
        Insert: {
          id?: string
          quote: string
          name: string
          role: string
          avatar_url: string
          created_at?: string | null
        }
        Update: {
          id?: string
          quote?: string
          name?: string
          role?: string
          avatar_url?: string
          created_at?: string | null
        }
        Relationships: []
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
    CompositeTypes: {
      [_ in never]: never
    }
  }
}

type DefaultSchema = Database[Extract<keyof Database, "public">]

export type Tables<
  DefaultSchemaTableNameOrOptions extends
    | keyof (DefaultSchema["Tables"] & DefaultSchema["Views"])
    | { schema: keyof Database },
  TableName extends DefaultSchemaTableNameOrOptions extends {
    schema: keyof Database
  }
    ? keyof (Database[DefaultSchemaTableNameOrOptions["schema"]]["Tables"] &
        Database[DefaultSchemaTableNameOrOptions["schema"]]["Views"])
    : never = never,
> = DefaultSchemaTableNameOrOptions extends { schema: keyof Database }
  ? (Database[DefaultSchemaTableNameOrOptions["schema"]]["Tables"] &
      Database[DefaultSchemaTableNameOrOptions["schema"]]["Views"])[TableName] extends {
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
    | { schema: keyof Database },
  TableName extends DefaultSchemaTableNameOrOptions extends {
    schema: keyof Database
  }
    ? keyof Database[DefaultSchemaTableNameOrOptions["schema"]]["Tables"]
    : never = never,
> = DefaultSchemaTableNameOrOptions extends { schema: keyof Database }
  ? Database[DefaultSchemaTableNameOrOptions["schema"]]["Tables"][TableName] extends {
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
    | { schema: keyof Database },
  TableName extends DefaultSchemaTableNameOrOptions extends {
    schema: keyof Database
  }
    ? keyof Database[DefaultSchemaTableNameOrOptions["schema"]]["Tables"]
    : never = never,
> = DefaultSchemaTableNameOrOptions extends { schema: keyof Database }
  ? Database[DefaultSchemaTableNameOrOptions["schema"]]["Tables"][TableName] extends {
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
    | { schema: keyof Database },
  EnumName extends DefaultSchemaEnumNameOrOptions extends {
    schema: keyof Database
  }
    ? keyof Database[DefaultSchemaEnumNameOrOptions["schema"]]["Enums"]
    : never = never,
> = DefaultSchemaEnumNameOrOptions extends { schema: keyof Database }
  ? Database[DefaultSchemaEnumNameOrOptions["schema"]]["Enums"][EnumName]
  : DefaultSchemaEnumNameOrOptions extends keyof DefaultSchema["Enums"]
    ? DefaultSchema["Enums"][DefaultSchemaEnumNameOrOptions]
    : never

export type CompositeTypes<
  PublicCompositeTypeNameOrOptions extends
    | keyof DefaultSchema["CompositeTypes"]
    | { schema: keyof Database },
  CompositeTypeName extends PublicCompositeTypeNameOrOptions extends {
    schema: keyof Database
  }
    ? keyof Database[PublicCompositeTypeNameOrOptions["schema"]]["CompositeTypes"]
    : never = never,
> = PublicCompositeTypeNameOrOptions extends { schema: keyof Database }
  ? Database[PublicCompositeTypeNameOrOptions["schema"]]["CompositeTypes"][CompositeTypeName]
  : PublicCompositeTypeNameOrOptions extends keyof DefaultSchema["CompositeTypes"]
    ? DefaultSchema["CompositeTypes"][PublicCompositeTypeNameOrOptions]
    : never

export const Constants = {
  public: {
    Enums: {},
  },
} as const
