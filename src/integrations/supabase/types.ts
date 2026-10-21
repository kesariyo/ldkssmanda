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
    PostgrestVersion: "14.18"
  }
  public: {
    Tables: {
      barang: {
        Row: {
          harga: number
          id: string
          nama: string
          satuan: string
          urutan: number
        }
        Insert: {
          harga: number
          id: string
          nama: string
          satuan: string
          urutan: number
        }
        Update: {
          harga?: number
          id?: string
          nama?: string
          satuan?: string
          urutan?: number
        }
        Relationships: []
      }
      kelompok: {
        Row: {
          id: string
          nama: string
          qr_token: string
          saldo_awal: number
          urutan: number
        }
        Insert: {
          id: string
          nama: string
          qr_token?: string
          saldo_awal?: number
          urutan: number
        }
        Update: {
          id?: string
          nama?: string
          qr_token?: string
          saldo_awal?: number
          urutan?: number
        }
        Relationships: []
      }
      panitia: {
        Row: {
          created_at: string
          id: string
          is_admin: boolean
          must_change_password: boolean
          nama: string
          no: number
          user_id: string | null
          username: string
        }
        Insert: {
          created_at?: string
          id?: string
          is_admin?: boolean
          must_change_password?: boolean
          nama: string
          no: number
          user_id?: string | null
          username: string
        }
        Update: {
          created_at?: string
          id?: string
          is_admin?: boolean
          must_change_password?: boolean
          nama?: string
          no?: number
          user_id?: string | null
          username?: string
        }
        Relationships: []
      }
      penilaian_individu: {
        Row: {
          aspek: string
          hari: number
          id: string
          nilai: number
          penilai_id: string
          peserta_id: string
          updated_at: string
        }
        Insert: {
          aspek: string
          hari: number
          id?: string
          nilai: number
          penilai_id: string
          peserta_id: string
          updated_at?: string
        }
        Update: {
          aspek?: string
          hari?: number
          id?: string
          nilai?: number
          penilai_id?: string
          peserta_id?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "penilaian_individu_penilai_id_fkey"
            columns: ["penilai_id"]
            isOneToOne: false
            referencedRelation: "panitia"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "penilaian_individu_peserta_id_fkey"
            columns: ["peserta_id"]
            isOneToOne: false
            referencedRelation: "peserta"
            referencedColumns: ["id"]
          },
        ]
      }
      penilaian_kelompok: {
        Row: {
          aspek: string
          id: string
          kelompok_id: string
          nilai: number
          penilai_id: string
          updated_at: string
        }
        Insert: {
          aspek: string
          id?: string
          kelompok_id: string
          nilai: number
          penilai_id: string
          updated_at?: string
        }
        Update: {
          aspek?: string
          id?: string
          kelompok_id?: string
          nilai?: number
          penilai_id?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "penilaian_kelompok_kelompok_id_fkey"
            columns: ["kelompok_id"]
            isOneToOne: false
            referencedRelation: "kelompok"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "penilaian_kelompok_kelompok_id_fkey"
            columns: ["kelompok_id"]
            isOneToOne: false
            referencedRelation: "kelompok_saldo"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "penilaian_kelompok_penilai_id_fkey"
            columns: ["penilai_id"]
            isOneToOne: false
            referencedRelation: "panitia"
            referencedColumns: ["id"]
          },
        ]
      }
      peserta: {
        Row: {
          id: string
          kelas: string
          kelompok_id: string
          nama: string
          no: number
          sekbid: number
        }
        Insert: {
          id?: string
          kelas: string
          kelompok_id: string
          nama: string
          no: number
          sekbid: number
        }
        Update: {
          id?: string
          kelas?: string
          kelompok_id?: string
          nama?: string
          no?: number
          sekbid?: number
        }
        Relationships: [
          {
            foreignKeyName: "peserta_kelompok_id_fkey"
            columns: ["kelompok_id"]
            isOneToOne: false
            referencedRelation: "kelompok"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "peserta_kelompok_id_fkey"
            columns: ["kelompok_id"]
            isOneToOne: false
            referencedRelation: "kelompok_saldo"
            referencedColumns: ["id"]
          },
        ]
      }
      transaksi: {
        Row: {
          created_at: string
          dibatalkan: boolean
          dibuat_oleh: string | null
          id: string
          jenis: string
          jumlah: number
          kelompok_id: string
          keterangan: string | null
          peserta_id: string | null
          ref_id: string | null
        }
        Insert: {
          created_at?: string
          dibatalkan?: boolean
          dibuat_oleh?: string | null
          id?: string
          jenis: string
          jumlah: number
          kelompok_id: string
          keterangan?: string | null
          peserta_id?: string | null
          ref_id?: string | null
        }
        Update: {
          created_at?: string
          dibatalkan?: boolean
          dibuat_oleh?: string | null
          id?: string
          jenis?: string
          jumlah?: number
          kelompok_id?: string
          keterangan?: string | null
          peserta_id?: string | null
          ref_id?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "transaksi_dibuat_oleh_fkey"
            columns: ["dibuat_oleh"]
            isOneToOne: false
            referencedRelation: "panitia"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "transaksi_kelompok_id_fkey"
            columns: ["kelompok_id"]
            isOneToOne: false
            referencedRelation: "kelompok"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "transaksi_kelompok_id_fkey"
            columns: ["kelompok_id"]
            isOneToOne: false
            referencedRelation: "kelompok_saldo"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "transaksi_peserta_id_fkey"
            columns: ["peserta_id"]
            isOneToOne: false
            referencedRelation: "peserta"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "transaksi_ref_id_fkey"
            columns: ["ref_id"]
            isOneToOne: false
            referencedRelation: "transaksi"
            referencedColumns: ["id"]
          },
        ]
      }
      transaksi_item: {
        Row: {
          barang_id: string
          harga: number
          id: string
          nama_barang: string
          qty: number
          subtotal: number
          transaksi_id: string
        }
        Insert: {
          barang_id: string
          harga: number
          id?: string
          nama_barang: string
          qty: number
          subtotal: number
          transaksi_id: string
        }
        Update: {
          barang_id?: string
          harga?: number
          id?: string
          nama_barang?: string
          qty?: number
          subtotal?: number
          transaksi_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "transaksi_item_barang_id_fkey"
            columns: ["barang_id"]
            isOneToOne: false
            referencedRelation: "barang"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "transaksi_item_transaksi_id_fkey"
            columns: ["transaksi_id"]
            isOneToOne: false
            referencedRelation: "transaksi"
            referencedColumns: ["id"]
          },
        ]
      }
      user_roles: {
        Row: {
          id: string
          role: Database["public"]["Enums"]["app_role"]
          user_id: string
        }
        Insert: {
          id?: string
          role: Database["public"]["Enums"]["app_role"]
          user_id: string
        }
        Update: {
          id?: string
          role?: Database["public"]["Enums"]["app_role"]
          user_id?: string
        }
        Relationships: []
      }
    }
    Views: {
      kelompok_saldo: {
        Row: {
          id: string | null
          nama: string | null
          saldo: number | null
          saldo_awal: number | null
          urutan: number | null
        }
        Insert: {
          id?: string | null
          nama?: string | null
          saldo?: never
          saldo_awal?: number | null
          urutan?: number | null
        }
        Update: {
          id?: string | null
          nama?: string | null
          saldo?: never
          saldo_awal?: number | null
          urutan?: number | null
        }
        Relationships: []
      }
    }
    Functions: {
      _saldo: { Args: { _kelompok_id: string }; Returns: number }
      batalkan_transaksi: {
        Args: { p_alasan: string; p_id: string }
        Returns: string
      }
      beri_reward: {
        Args: {
          p_jenis: string
          p_kelompok_id: string
          p_keterangan: string
          p_peserta_id: string
        }
        Returns: string
      }
      buat_belanja: {
        Args: { p_items: Json; p_kelompok_id: string }
        Returns: string
      }
      clear_must_change_password: { Args: never; Returns: undefined }
      current_panitia_id: { Args: never; Returns: string }
      has_role: {
        Args: {
          _role: Database["public"]["Enums"]["app_role"]
          _user_id: string
        }
        Returns: boolean
      }
      is_panitia: { Args: { _user_id: string }; Returns: boolean }
    }
    Enums: {
      app_role: "admin"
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
    Enums: {
      app_role: ["admin"],
    },
  },
} as const
