import { createClient } from '@supabase/supabase-js'

const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL!
const supabaseAnonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!

export const supabase = createClient(supabaseUrl, supabaseAnonKey)

export type Batch = {
  id: string
  slug: string
  event_name: string
  org_name: string
  issue_date: string
  sub_text: string
  template: string
  accent: string
  access_code: string
  verify_mode: string
  created_at: string
}

export type Recipient = {
  id: string
  batch_id: string
  name: string
  created_at: string
}
