import { createClient, SupabaseClient } from "@supabase/supabase-js";

const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
const anonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;

export const isSupabaseConfigured = Boolean(url && anonKey);
let client: SupabaseClient | null = null;

export function supabase() {
  if (!url || !anonKey) throw new Error("Supabase is not configured. Add the project URL and publishable key in Vercel.");
  if (!client) client = createClient(url, anonKey, {
    auth: { persistSession: true, autoRefreshToken: true, detectSessionInUrl: true }
  });
  return client;
}

export type Transaction = {
  id: string; amount: number; type: "income" | "expense"; category: string;
  note: string; payment_method: string; occurred_on: string; created_at: string;
};

export const money = (amount: number, currency = "INR") =>
  new Intl.NumberFormat("en-IN", { style: "currency", currency, maximumFractionDigits: 0 }).format(amount);

export const categories = ["Food & dining","Transport","Shopping","Bills & utilities","Health","Education","Entertainment","Salary","Freelance","Investment","Other"];

export const localDateKey = (date = new Date()) => {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
};
export const localMonthKey = (date = new Date()) => localDateKey(date).slice(0, 7);
