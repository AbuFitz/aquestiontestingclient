
export type Json = string | number | boolean | null | { [key: string]: Json | undefined } | Json[]

export type Database = {
  
  "public": {
          Tables: {
            "appointment_events": {
                  Row: {
                    "actor_id": string | null,"actor_role": string,"appointment_id": string,"at": string,"detail": NonNullable<Json>,"event": string,"id": number,"staff_only": boolean
                  }
                  ComputedFields: never
                  Insert: {
                    "actor_id"?: string | null,"actor_role": string,"appointment_id": string,"at"?: string,"detail"?: NonNullable<Json>,"event": string,"id"?: never,"staff_only"?: boolean
                  }
                  Update: {
                    "actor_id"?: string | null,"actor_role"?: string,"appointment_id"?: string,"at"?: string,"detail"?: NonNullable<Json>,"event"?: string,"id"?: never,"staff_only"?: boolean
                  }
                  Relationships: [
                    {
      foreignKeyName: "appointment_events_appointment_id_fkey"
      columns: ["appointment_id"]
isOneToOne: false
      referencedRelation: "appointments"
      referencedColumns: ["id"]
    }
                  ]
                },"appointment_staff_notes": {
                  Row: {
                    "appointment_id": string,"note": string,"updated_at": string,"updated_by": string | null
                  }
                  ComputedFields: never
                  Insert: {
                    "appointment_id": string,"note": string,"updated_at"?: string,"updated_by"?: string | null
                  }
                  Update: {
                    "appointment_id"?: string,"note"?: string,"updated_at"?: string,"updated_by"?: string | null
                  }
                  Relationships: [
                    {
      foreignKeyName: "appointment_staff_notes_appointment_id_fkey"
      columns: ["appointment_id"]
isOneToOne: true
      referencedRelation: "appointments"
      referencedColumns: ["id"]
    }
                  ]
                },"appointments": {
                  Row: {
                    "barber_id": string,"booked_for": string,"buffer_min": number,"cancel_reason": string | null,"cancelled_at": string | null,"cancelled_by_role": string | null,"completed_at": string | null,"created_at": string,"created_by": string | null,"customer_id": string,"customer_note": string | null,"dependant_label": string | null,"diary_entry_id": string,"duration_min": number,"ends_at": string,"fee_simulated_minor": number,"fee_waived": boolean,"fee_waiver_reason": string | null,"id": string,"late_review_requested_at": string | null,"late_review_to": string | null,"no_show_at": string | null,"offering_id": string | null,"original_starts_at": string,"policy": NonNullable<Json>,"price_minor": number,"reference": string,"rescheduled_count": number,"service_name": string,"source": string,"starts_at": string,"status": Database["public"]['Enums']["appointment_status"]
                  }
                  ComputedFields: never
                  Insert: {
                    "barber_id": string,"booked_for"?: string,"buffer_min"?: number,"cancel_reason"?: string | null,"cancelled_at"?: string | null,"cancelled_by_role"?: string | null,"completed_at"?: string | null,"created_at"?: string,"created_by"?: string | null,"customer_id": string,"customer_note"?: string | null,"dependant_label"?: string | null,"diary_entry_id": string,"duration_min": number,"ends_at": string,"fee_simulated_minor"?: number,"fee_waived"?: boolean,"fee_waiver_reason"?: string | null,"id"?: string,"late_review_requested_at"?: string | null,"late_review_to"?: string | null,"no_show_at"?: string | null,"offering_id"?: string | null,"original_starts_at": string,"policy": NonNullable<Json>,"price_minor": number,"reference": string,"rescheduled_count"?: number,"service_name": string,"source"?: string,"starts_at": string,"status"?: Database["public"]['Enums']["appointment_status"]
                  }
                  Update: {
                    "barber_id"?: string,"booked_for"?: string,"buffer_min"?: number,"cancel_reason"?: string | null,"cancelled_at"?: string | null,"cancelled_by_role"?: string | null,"completed_at"?: string | null,"created_at"?: string,"created_by"?: string | null,"customer_id"?: string,"customer_note"?: string | null,"dependant_label"?: string | null,"diary_entry_id"?: string,"duration_min"?: number,"ends_at"?: string,"fee_simulated_minor"?: number,"fee_waived"?: boolean,"fee_waiver_reason"?: string | null,"id"?: string,"late_review_requested_at"?: string | null,"late_review_to"?: string | null,"no_show_at"?: string | null,"offering_id"?: string | null,"original_starts_at"?: string,"policy"?: NonNullable<Json>,"price_minor"?: number,"reference"?: string,"rescheduled_count"?: number,"service_name"?: string,"source"?: string,"starts_at"?: string,"status"?: Database["public"]['Enums']["appointment_status"]
                  }
                  Relationships: [
                    {
      foreignKeyName: "appointments_barber_id_fkey"
      columns: ["barber_id"]
isOneToOne: false
      referencedRelation: "barbers"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "appointments_customer_id_fkey"
      columns: ["customer_id"]
isOneToOne: false
      referencedRelation: "customers"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "appointments_diary_entry_id_fkey"
      columns: ["diary_entry_id"]
isOneToOne: true
      referencedRelation: "diary_entries"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "appointments_offering_id_fkey"
      columns: ["offering_id"]
isOneToOne: false
      referencedRelation: "service_offerings"
      referencedColumns: ["id"]
    }
                  ]
                },"audit_events": {
                  Row: {
                    "action": string,"actor_id": string | null,"actor_role": string,"at": string,"detail": NonNullable<Json>,"entity": string,"entity_id": string | null,"id": number
                  }
                  ComputedFields: never
                  Insert: {
                    "action": string,"actor_id"?: string | null,"actor_role": string,"at"?: string,"detail"?: NonNullable<Json>,"entity": string,"entity_id"?: string | null,"id"?: never
                  }
                  Update: {
                    "action"?: string,"actor_id"?: string | null,"actor_role"?: string,"at"?: string,"detail"?: NonNullable<Json>,"entity"?: string,"entity_id"?: string | null,"id"?: never
                  }
                  Relationships: [
                    
                  ]
                },"barbers": {
                  Row: {
                    "active": boolean,"bio_line": string,"created_at": string,"id": string,"name": string,"slug": string,"sort_order": number,"user_id": string | null
                  }
                  ComputedFields: never
                  Insert: {
                    "active"?: boolean,"bio_line"?: string,"created_at"?: string,"id"?: string,"name": string,"slug": string,"sort_order"?: number,"user_id"?: string | null
                  }
                  Update: {
                    "active"?: boolean,"bio_line"?: string,"created_at"?: string,"id"?: string,"name"?: string,"slug"?: string,"sort_order"?: number,"user_id"?: string | null
                  }
                  Relationships: [
                    
                  ]
                },"contact_enquiries": {
                  Row: {
                    "created_at": string,"email": string,"id": string,"message": string,"name": string
                  }
                  ComputedFields: never
                  Insert: {
                    "created_at"?: string,"email": string,"id"?: string,"message": string,"name": string
                  }
                  Update: {
                    "created_at"?: string,"email"?: string,"id"?: string,"message"?: string,"name"?: string
                  }
                  Relationships: [
                    
                  ]
                },"customers": {
                  Row: {
                    "created_at": string,"email": string | null,"full_name": string,"id": string,"kind": string,"phone": string | null,"user_id": string | null
                  }
                  ComputedFields: never
                  Insert: {
                    "created_at"?: string,"email"?: string | null,"full_name": string,"id"?: string,"kind"?: string,"phone"?: string | null,"user_id"?: string | null
                  }
                  Update: {
                    "created_at"?: string,"email"?: string | null,"full_name"?: string,"id"?: string,"kind"?: string,"phone"?: string | null,"user_id"?: string | null
                  }
                  Relationships: [
                    
                  ]
                },"demo_clock": {
                  Row: {
                    "fixed_now": string | null,"id": boolean
                  }
                  ComputedFields: never
                  Insert: {
                    "fixed_now"?: string | null,"id"?: boolean
                  }
                  Update: {
                    "fixed_now"?: string | null,"id"?: boolean
                  }
                  Relationships: [
                    
                  ]
                },"diary_entries": {
                  Row: {
                    "active": boolean,"barber_id": string,"created_at": string,"created_by": string | null,"ends_at": string,"id": string,"kind": Database["public"]['Enums']["diary_kind"],"occupied_until": string,"reason": string | null,"starts_at": string
                  }
                  ComputedFields: never
                  Insert: {
                    "active"?: boolean,"barber_id": string,"created_at"?: string,"created_by"?: string | null,"ends_at": string,"id"?: string,"kind": Database["public"]['Enums']["diary_kind"],"occupied_until": string,"reason"?: string | null,"starts_at": string
                  }
                  Update: {
                    "active"?: boolean,"barber_id"?: string,"created_at"?: string,"created_by"?: string | null,"ends_at"?: string,"id"?: string,"kind"?: Database["public"]['Enums']["diary_kind"],"occupied_until"?: string,"reason"?: string | null,"starts_at"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "diary_entries_barber_id_fkey"
      columns: ["barber_id"]
isOneToOne: false
      referencedRelation: "barbers"
      referencedColumns: ["id"]
    }
                  ]
                },"email_outbox": {
                  Row: {
                    "appointment_id": string | null,"attempts": number,"captured_at": string | null,"created_at": string,"dedupe_key": string,"id": string,"payload": NonNullable<Json>,"rendered_html": string | null,"rendered_subject": string | null,"rendered_text": string | null,"send_after": string,"status": string,"superseded_reason": string | null,"template": string,"to_email": string
                  }
                  ComputedFields: never
                  Insert: {
                    "appointment_id"?: string | null,"attempts"?: number,"captured_at"?: string | null,"created_at"?: string,"dedupe_key": string,"id"?: string,"payload": NonNullable<Json>,"rendered_html"?: string | null,"rendered_subject"?: string | null,"rendered_text"?: string | null,"send_after": string,"status"?: string,"superseded_reason"?: string | null,"template": string,"to_email": string
                  }
                  Update: {
                    "appointment_id"?: string | null,"attempts"?: number,"captured_at"?: string | null,"created_at"?: string,"dedupe_key"?: string,"id"?: string,"payload"?: NonNullable<Json>,"rendered_html"?: string | null,"rendered_subject"?: string | null,"rendered_text"?: string | null,"send_after"?: string,"status"?: string,"superseded_reason"?: string | null,"template"?: string,"to_email"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "email_outbox_appointment_id_fkey"
      columns: ["appointment_id"]
isOneToOne: false
      referencedRelation: "appointments"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "email_outbox_template_fkey"
      columns: ["template"]
isOneToOne: false
      referencedRelation: "email_templates"
      referencedColumns: ["key"]
    }
                  ]
                },"email_templates": {
                  Row: {
                    "heading": string,"intro": string,"key": string,"subject": string,"updated_at": string,"updated_by": string | null
                  }
                  ComputedFields: never
                  Insert: {
                    "heading": string,"intro": string,"key": string,"subject": string,"updated_at"?: string,"updated_by"?: string | null
                  }
                  Update: {
                    "heading"?: string,"intro"?: string,"key"?: string,"subject"?: string,"updated_at"?: string,"updated_by"?: string | null
                  }
                  Relationships: [
                    
                  ]
                },"idempotency_keys": {
                  Row: {
                    "actor": string,"created_at": string,"key": string,"result": NonNullable<Json>,"scope": string
                  }
                  ComputedFields: never
                  Insert: {
                    "actor": string,"created_at"?: string,"key": string,"result": NonNullable<Json>,"scope": string
                  }
                  Update: {
                    "actor"?: string,"created_at"?: string,"key"?: string,"result"?: NonNullable<Json>,"scope"?: string
                  }
                  Relationships: [
                    
                  ]
                },"memberships": {
                  Row: {
                    "barber_id": string | null,"created_at": string,"role": Database["public"]['Enums']["app_role"],"user_id": string
                  }
                  ComputedFields: never
                  Insert: {
                    "barber_id"?: string | null,"created_at"?: string,"role": Database["public"]['Enums']["app_role"],"user_id": string
                  }
                  Update: {
                    "barber_id"?: string | null,"created_at"?: string,"role"?: Database["public"]['Enums']["app_role"],"user_id"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "memberships_barber_id_fkey"
      columns: ["barber_id"]
isOneToOne: false
      referencedRelation: "barbers"
      referencedColumns: ["id"]
    }
                  ]
                },"policy_versions": {
                  Row: {
                    "created_at": string,"created_by": string | null,"cutoff_minutes": number,"effective_from": string,"id": string,"late_cancel_fee_pct": number,"no_show_fee_pct": number,"source_note": string | null
                  }
                  ComputedFields: never
                  Insert: {
                    "created_at"?: string,"created_by"?: string | null,"cutoff_minutes": number,"effective_from": string,"id"?: string,"late_cancel_fee_pct": number,"no_show_fee_pct": number,"source_note"?: string | null
                  }
                  Update: {
                    "created_at"?: string,"created_by"?: string | null,"cutoff_minutes"?: number,"effective_from"?: string,"id"?: string,"late_cancel_fee_pct"?: number,"no_show_fee_pct"?: number,"source_note"?: string | null
                  }
                  Relationships: [
                    
                  ]
                },"profiles": {
                  Row: {
                    "created_at": string,"full_name": string | null,"id": string,"phone": string | null
                  }
                  ComputedFields: never
                  Insert: {
                    "created_at"?: string,"full_name"?: string | null,"id": string,"phone"?: string | null
                  }
                  Update: {
                    "created_at"?: string,"full_name"?: string | null,"id"?: string,"phone"?: string | null
                  }
                  Relationships: [
                    
                  ]
                },"schedule_exceptions": {
                  Row: {
                    "barber_id": string | null,"created_at": string,"created_by": string | null,"during": unknown,"id": string,"kind": string,"reason": string
                  }
                  ComputedFields: never
                  Insert: {
                    "barber_id"?: string | null,"created_at"?: string,"created_by"?: string | null,"during": unknown,"id"?: string,"kind": string,"reason"?: string
                  }
                  Update: {
                    "barber_id"?: string | null,"created_at"?: string,"created_by"?: string | null,"during"?: unknown,"id"?: string,"kind"?: string,"reason"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "schedule_exceptions_barber_id_fkey"
      columns: ["barber_id"]
isOneToOne: false
      referencedRelation: "barbers"
      referencedColumns: ["id"]
    }
                  ]
                },"service_offerings": {
                  Row: {
                    "age_band": string | null,"any_family": string | null,"barber_id": string,"buffer_after_min": number,"category": string,"description": string,"duration_min": number | null,"id": string,"name": string,"price_minor": number,"slug": string,"sort_order": number,"status": string
                  }
                  ComputedFields: never
                  Insert: {
                    "age_band"?: string | null,"any_family"?: string | null,"barber_id": string,"buffer_after_min"?: number,"category": string,"description"?: string,"duration_min"?: number | null,"id"?: string,"name": string,"price_minor": number,"slug": string,"sort_order"?: number,"status"?: string
                  }
                  Update: {
                    "age_band"?: string | null,"any_family"?: string | null,"barber_id"?: string,"buffer_after_min"?: number,"category"?: string,"description"?: string,"duration_min"?: number | null,"id"?: string,"name"?: string,"price_minor"?: number,"slug"?: string,"sort_order"?: number,"status"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "service_offerings_barber_id_fkey"
      columns: ["barber_id"]
isOneToOne: false
      referencedRelation: "barbers"
      referencedColumns: ["id"]
    }
                  ]
                },"studio": {
                  Row: {
                    "booking_horizon_days": number,"id": boolean,"lead_time_minutes": number,"name": string,"slot_step_minutes": number,"timezone": string,"updated_at": string
                  }
                  ComputedFields: never
                  Insert: {
                    "booking_horizon_days"?: number,"id"?: boolean,"lead_time_minutes"?: number,"name": string,"slot_step_minutes"?: number,"timezone"?: string,"updated_at"?: string
                  }
                  Update: {
                    "booking_horizon_days"?: number,"id"?: boolean,"lead_time_minutes"?: number,"name"?: string,"slot_step_minutes"?: number,"timezone"?: string,"updated_at"?: string
                  }
                  Relationships: [
                    
                  ]
                },"studio_hours": {
                  Row: {
                    "closes": string | null,"opens": string | null,"weekday": number
                  }
                  ComputedFields: never
                  Insert: {
                    "closes"?: string | null,"opens"?: string | null,"weekday": number
                  }
                  Update: {
                    "closes"?: string | null,"opens"?: string | null,"weekday"?: number
                  }
                  Relationships: [
                    
                  ]
                },"working_periods": {
                  Row: {
                    "barber_id": string,"effective_from": string,"effective_to": string | null,"ends_at": string,"id": string,"starts_at": string,"weekday": number
                  }
                  ComputedFields: never
                  Insert: {
                    "barber_id": string,"effective_from"?: string,"effective_to"?: string | null,"ends_at": string,"id"?: string,"starts_at": string,"weekday": number
                  }
                  Update: {
                    "barber_id"?: string,"effective_from"?: string,"effective_to"?: string | null,"ends_at"?: string,"id"?: string,"starts_at"?: string,"weekday"?: number
                  }
                  Relationships: [
                    {
      foreignKeyName: "working_periods_barber_id_fkey"
      columns: ["barber_id"]
isOneToOne: false
      referencedRelation: "barbers"
      referencedColumns: ["id"]
    }
                  ]
                }
          }
          Views: {
            [_ in never]: never
          }
          Functions: {
            "actor_role":
{ Args: Record<PropertyKey, never>; Returns: string
                           },
"add_time_off":
{ Args: { "p_acknowledge"?: boolean,"p_barber": string,"p_from": string,"p_kind": string,"p_reason"?: string,"p_to": string }; Returns: Json
                           },
"app_now":
{ Args: Record<PropertyKey, never>; Returns: string
                           },
"available_slots":
{ Args: { "p_from": string,"p_offering": string,"p_to": string }; Returns: {
              "barber_id": string,"ends_at": string,"offering_id": string,"starts_at": string
            }[]
                           },
"available_slots_any":
{ Args: { "p_family": string,"p_from": string,"p_to": string }; Returns: {
              "barber_id": string,"ends_at": string,"offering_id": string,"starts_at": string
            }[]
                           },
"book_appointment":
{ Args: { "p_booked_for"?: string,"p_dependant"?: string,"p_idem": string,"p_note"?: string,"p_offering": string,"p_start": string }; Returns: Json
                           },
"can_staff":
{ Args: { "p_barber": string }; Returns: boolean
                           },
"cancel_appointment":
{ Args: { "p_appointment": string,"p_reason"?: string,"p_waive_fee"?: boolean,"p_waive_reason"?: string }; Returns: Json
                           },
"cancel_preview":
{ Args: { "p_appointment": string }; Returns: Json
                           },
"create_block":
{ Args: { "p_barber": string,"p_end": string,"p_reason"?: string,"p_start": string }; Returns: Json
                           },
"current_policy":
{ Args: Record<PropertyKey, never>; Returns: Json
                           },
"decline_late_request":
{ Args: { "p_appointment": string,"p_reason"?: string }; Returns: undefined
                           },
"enqueue_email":
{ Args: { "p_appt": string,"p_dedupe": string,"p_extra"?: Json,"p_send_after": string,"p_template": string }; Returns: undefined
                           },
"gen_reference":
{ Args: Record<PropertyKey, never>; Returns: string
                           },
"is_owner":
{ Args: Record<PropertyKey, never>; Returns: boolean
                           },
"is_staff":
{ Args: Record<PropertyKey, never>; Returns: boolean
                           },
"log_audit":
{ Args: { "p_action": string,"p_detail"?: Json,"p_entity": string,"p_entity_id": string }; Returns: undefined
                           },
"log_event":
{ Args: { "p_appt": string,"p_detail"?: Json,"p_event": string,"p_role": string,"p_staff_only"?: boolean }; Returns: undefined
                           },
"mark_appointment":
{ Args: { "p_appointment": string,"p_outcome": string,"p_waive_fee"?: boolean,"p_waive_reason"?: string }; Returns: Json
                           },
"my_barber_id":
{ Args: Record<PropertyKey, never>; Returns: string
                           },
"my_customer_id":
{ Args: Record<PropertyKey, never>; Returns: string
                           },
"next_slot":
{ Args: { "p_offering": string }; Returns: string
                           },
"pick_any_offering":
{ Args: { "p_family": string,"p_start": string }; Returns: string
                           },
"remove_block":
{ Args: { "p_entry": string }; Returns: undefined
                           },
"remove_time_off":
{ Args: { "p_id": string }; Returns: undefined
                           },
"reschedule_appointment":
{ Args: { "p_appointment": string,"p_new_start": string,"p_reason"?: string }; Returns: Json
                           },
"set_policy":
{ Args: { "p_cutoff": number,"p_late_pct": number,"p_no_show_pct": number,"p_note"?: string }; Returns: string
                           },
"slot_problem":
{ Args: { "p_barber": string,"p_end": string,"p_ignore": string,"p_mode": string,"p_occupied_until": string,"p_start": string }; Returns: string
                           },
"staff_create_appointment":
{ Args: { "p_email"?: string,"p_name": string,"p_note"?: string,"p_offering": string,"p_phone"?: string,"p_source"?: string,"p_start": string }; Returns: Json
                           },
"studio_counts":
{ Args: { "p_barber"?: string,"p_from": string,"p_to": string }; Returns: {
              "booked": number,"cancelled": number,"completed": number,"fees_simulated_minor": number,"no_show": number,"scope": string
            }[]
                           },
"studio_tz":
{ Args: Record<PropertyKey, never>; Returns: string
                           },
"supersede_reminders":
{ Args: { "p_appt": string,"p_reason": string }; Returns: undefined
                           },
"time_off_conflicts":
{ Args: { "p_barber": string,"p_from": string,"p_to": string }; Returns: {
              "appointment_id": string,"barber_id": string,"customer_name": string,"reference": string,"service_name": string,"starts_at": string
            }[]
                           }
          }
          Enums: {
            "app_role": "owner"|"barber","appointment_status": "booked"|"completed"|"cancelled"|"no_show","diary_kind": "appointment"|"block"
          }
          CompositeTypes: {
            [_ in never]: never
          }
        }
}

type DatabaseWithoutInternals = Omit<Database, '__InternalSupabase'>

type DefaultSchema = DatabaseWithoutInternals[Extract<keyof Database, "public">]

export type Tables<
  DefaultSchemaTableNameOrOptions extends
    | keyof (DefaultSchema["Tables"] & DefaultSchema["Views"])
    | { schema: keyof DatabaseWithoutInternals },
  TableName extends DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof (DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"] &
        DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Views"])
    : never = never
> = DefaultSchemaTableNameOrOptions extends { schema: keyof DatabaseWithoutInternals }
  ? (DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"] &
      DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Views"])[TableName] extends {
      Row: infer R
    }
    ? R
    : never
  : DefaultSchemaTableNameOrOptions extends keyof (DefaultSchema["Tables"] & DefaultSchema["Views"])
  ? (DefaultSchema["Tables"] & DefaultSchema["Views"])[DefaultSchemaTableNameOrOptions] extends {
      Row: infer R
    }
    ? R
    : never
  : never

export type TablesInsert<
  DefaultSchemaTableNameOrOptions extends
    | keyof DefaultSchema["Tables"]
    | { schema: keyof DatabaseWithoutInternals },
  TableName extends DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"]
    : never = never
> = DefaultSchemaTableNameOrOptions extends { schema: keyof DatabaseWithoutInternals }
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
  TableName extends DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"]
    : never = never
> = DefaultSchemaTableNameOrOptions extends { schema: keyof DatabaseWithoutInternals }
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
  EnumName extends DefaultSchemaEnumNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaEnumNameOrOptions["schema"]]["Enums"]
    : never = never
> = DefaultSchemaEnumNameOrOptions extends { schema: keyof DatabaseWithoutInternals }
  ? DatabaseWithoutInternals[DefaultSchemaEnumNameOrOptions["schema"]]["Enums"][EnumName]
  : DefaultSchemaEnumNameOrOptions extends keyof DefaultSchema["Enums"]
  ? DefaultSchema["Enums"][DefaultSchemaEnumNameOrOptions]
  : never

export type CompositeTypes<
  PublicCompositeTypeNameOrOptions extends
    | keyof DefaultSchema["CompositeTypes"]
    | { schema: keyof DatabaseWithoutInternals },
  CompositeTypeName extends PublicCompositeTypeNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions["schema"]]["CompositeTypes"]
    : never = never
> = PublicCompositeTypeNameOrOptions extends { schema: keyof DatabaseWithoutInternals }
  ? DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions["schema"]]["CompositeTypes"][CompositeTypeName]
  : PublicCompositeTypeNameOrOptions extends keyof DefaultSchema["CompositeTypes"]
  ? DefaultSchema["CompositeTypes"][PublicCompositeTypeNameOrOptions]
  : never

export const Constants = {
  "public": {
          Enums: {
            "app_role": ["owner", "barber"],"appointment_status": ["booked", "completed", "cancelled", "no_show"],"diary_kind": ["appointment", "block"]
          }
        }
} as const
