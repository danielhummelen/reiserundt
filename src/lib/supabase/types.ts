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
      profiles: {
        Row: {
          id: string
          display_name: string | null
          avatar_url: string | null
          created_at: string
        }
        Insert: {
          id: string
          display_name?: string | null
          avatar_url?: string | null
          created_at?: string
        }
        Update: {
          display_name?: string | null
          avatar_url?: string | null
        }
        Relationships: []
      }
      trips: {
        Row: {
          id: string
          user_id: string
          title: string
          description: string | null
          cover_image_path: string | null
          is_public: boolean
          public_slug: string | null
          created_at: string
          updated_at: string
        }
        Insert: {
          id?: string
          user_id: string
          title: string
          description?: string | null
          cover_image_path?: string | null
          is_public?: boolean
          public_slug?: string | null
          created_at?: string
          updated_at?: string
        }
        Update: {
          title?: string
          description?: string | null
          cover_image_path?: string | null
          is_public?: boolean
          public_slug?: string | null
          updated_at?: string
        }
        Relationships: []
      }
      waypoints: {
        Row: {
          id: string
          trip_id: string
          order_index: number
          title: string
          description: string | null
          lat: number
          lng: number
          created_at: string
        }
        Insert: {
          id?: string
          trip_id: string
          order_index?: number
          title: string
          description?: string | null
          lat: number
          lng: number
          created_at?: string
        }
        Update: {
          order_index?: number
          title?: string
          description?: string | null
          lat?: number
          lng?: number
        }
        Relationships: [
          {
            foreignKeyName: "waypoints_trip_id_fkey"
            columns: ["trip_id"]
            isOneToOne: false
            referencedRelation: "trips"
            referencedColumns: ["id"]
          }
        ]
      }
      waypoint_photos: {
        Row: {
          id: string
          waypoint_id: string
          storage_path: string
          caption: string | null
          order_index: number
          created_at: string
        }
        Insert: {
          id?: string
          waypoint_id: string
          storage_path: string
          caption?: string | null
          order_index?: number
          created_at?: string
        }
        Update: {
          caption?: string | null
          order_index?: number
        }
        Relationships: [
          {
            foreignKeyName: "waypoint_photos_waypoint_id_fkey"
            columns: ["waypoint_id"]
            isOneToOne: false
            referencedRelation: "waypoints"
            referencedColumns: ["id"]
          }
        ]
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
