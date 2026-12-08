import { createBrowserClient } from "@supabase/ssr"

export const isSupabaseConfigured =
  !!process.env.NEXT_PUBLIC_SUPABASE_URL &&
  !!process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY

export const createClient = () => {
  if (!isSupabaseConfigured) {
    throw new Error(
      "Supabase is not configured. Check your environment variables."
    )
  }

  return createBrowserClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL,
    process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY
  )
}

// Singleton instance for Client Components
export const supabase = createClient()
