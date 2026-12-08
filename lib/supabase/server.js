import "server-only"

import { createServerClient } from "@supabase/ssr"
import { cookies } from "next/headers"

export const isSupabaseConfigured =
  !!process.env.NEXT_PUBLIC_SUPABASE_URL &&
  !!process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY

export const createClient = async () => {
  if (!isSupabaseConfigured) {
    throw new Error(
      "Supabase is not configured. Check your environment variables."
    )
  }

  const cookieStore = await cookies()

  return createServerClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL,
    process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY,
    {
      cookies: {
        getAll() {
          return cookieStore.getAll()
        },

        setAll(cookiesToSet) {
          try {
            cookiesToSet.forEach(({ name, value, options }) => {
              cookieStore.set(name, value, options)
            })
          } catch {
            // Cookie updates from Server Components
            // should be handled by the Next.js proxy.
          }
        },
      },
    }
  )
}
