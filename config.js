// ============================================================================
// KONFIGURASI SUPABASE — WEDDING PLANNER ANJARGHEE INVITATION
// ============================================================================
const SUPABASE_URL = "https://awzksirhgnjtarkxyfza.supabase.co";
const SUPABASE_PUBLISHABLE_KEY = "sb_publishable_C0wKqVfGf5Fn8mnqWj8t0w_047o8kzX";

// Inisialisasi client Supabase (menggunakan SDK dari CDN)
const supabaseClient = window.supabase.createClient(
  SUPABASE_URL,
  SUPABASE_PUBLISHABLE_KEY
);