"use client"

import { createClient } from "@/lib/supabase/server"
import { redirect } from "next/navigation"
import { AdminDashboard } from "@/components/admin-dashboard"

export default async function AdminPage() {
  console.log("[v0] Admin page loading...")

  const supabase = createClient()
  let user = null
  let tournaments = []
  let disputes = []
  let users = []
  let matchResults = []
  let error = null

  try {
    console.log("[v0] Getting user data...")
    // Get current user
    const { data: userData, error: userError } = await supabase.auth.getUser()

    console.log("[v0] User data result:", { userData: !!userData, userError: !!userError })

    if (userError || !userData.user) {
      console.log("[v0] No user found, redirecting to login")
      redirect("/auth/login")
    }
    user = userData.user

    console.log("[v0] User found:", user.id, user.email)

    const adminUserIds = process.env.ADMIN_USER_IDS ? process.env.ADMIN_USER_IDS.split(",").map((id) => id.trim()) : []

    console.log("[v0] Environment check - NODE_ENV:", process.env.NODE_ENV)
    console.log("[v0] Admin check - User ID:", user.id)
    console.log("[v0] Admin check - User email:", user.email)
    console.log("[v0] Admin check - Admin IDs from env:", adminUserIds)

    // Check if user is admin with multiple fallback methods
    const isAdminById = adminUserIds.includes(user.id)
    const isAdminByEmail = user.email?.endsWith("@admin.com")
    const isDevMode = process.env.NODE_ENV === "development"

    console.log("[v0] Admin check - By ID:", isAdminById)
    console.log("[v0] Admin check - By email:", isAdminByEmail)
    console.log("[v0] Admin check - Dev mode:", isDevMode)

    const isAdmin = isAdminById || isAdminByEmail || isDevMode

    console.log("[v0] Admin check - Final result:", isAdmin)

    if (!isAdmin) {
      console.log("[v0] Access denied - user is not admin")
      error = "access_denied"
    } else {
      console.log("[v0] Admin access granted, fetching data...")

      console.log("[v0] Checking if tables exist...")
      const { error: tableCheckError } = await supabase.from("tournaments").select("id").limit(1)

      console.log("[v0] Table check result:", { error: !!tableCheckError })

      if (tableCheckError && tableCheckError.message.includes("does not exist")) {
        // Tables don't exist, use fallback data
        tournaments = []
        disputes = []
        users = []
        matchResults = []
      } else {
        // Fetch all tournaments
        const { data: tournamentsData } = await supabase
          .from("tournaments")
          .select(`
            *,
            profiles:organizer_id (username, full_name),
            tournament_participants (count)
          `)
          .order("created_at", { ascending: false })

        tournaments = tournamentsData || []

        // Fetch all disputes
        const { data: disputesData } = await supabase
          .from("match_disputes")
          .select(`
            *,
            matches (
              id,
              round,
              match_number,
              tournament_id,
              tournaments (title, game)
            ),
            disputed_by_profile:disputed_by (username, full_name, email)
          `)
          .order("created_at", { ascending: false })

        disputes = disputesData || []

        // Fetch all match results
        const { data: resultsData } = await supabase
          .from("match_results")
          .select(`
            *,
            matches (
              id,
              round,
              match_number,
              tournament_id,
              tournaments (title, game)
            ),
            submitted_by_profile:submitted_by (username, full_name, email)
          `)
          .order("submitted_at", { ascending: false })
          .limit(50)

        matchResults = resultsData || []

        // Fetch user profiles
        const { data: usersData } = await supabase
          .from("profiles")
          .select("*")
          .order("created_at", { ascending: false })
          .limit(100)

        users = usersData || []
      }
    }
  } catch (err) {
    console.error("[v0] Admin dashboard error details:", {
      message: err.message,
      name: err.name,
      stack: err.stack,
    })

    if (err.message?.includes("JWT")) {
      console.log("[v0] JWT error, redirecting to login")
      redirect("/auth/login")
    }

    console.log("[v0] Non-JWT error, setting error state")
    error = "system_error"
  }

  if (error === "access_denied") {
    return (
      <div className="min-h-screen bg-slate-900 flex items-center justify-center">
        <div className="max-w-md mx-auto text-center">
          <div className="bg-slate-800 rounded-lg p-8 border border-slate-700">
            <div className="text-red-400 text-6xl mb-4">🚫</div>
            <h1 className="text-2xl font-bold text-white mb-4">Access Denied</h1>
            <p className="text-slate-300 mb-6">You don't have permission to access the admin dashboard.</p>
            <div className="text-sm text-slate-400 mb-6">
              <p>User ID: {user?.id}</p>
              <p>Email: {user?.email}</p>
            </div>
            <button
              onClick={() => window.history.back()}
              className="bg-blue-600 hover:bg-blue-700 text-white px-6 py-2 rounded-lg transition-colors"
            >
              Go Back
            </button>
          </div>
        </div>
      </div>
    )
  }

  if (error === "system_error") {
    return (
      <div className="min-h-screen bg-slate-900 flex items-center justify-center">
        <div className="max-w-md mx-auto text-center">
          <div className="bg-slate-800 rounded-lg p-8 border border-slate-700">
            <div className="text-yellow-400 text-6xl mb-4">⚠️</div>
            <h1 className="text-2xl font-bold text-white mb-4">System Error</h1>
            <p className="text-slate-300 mb-6">
              There was an error loading the admin dashboard. Please try again later.
            </p>
            <button
              onClick={() => window.location.reload()}
              className="bg-blue-600 hover:bg-blue-700 text-white px-6 py-2 rounded-lg transition-colors mr-4"
            >
              Retry
            </button>
            <button
              onClick={() => window.history.back()}
              className="bg-slate-600 hover:bg-slate-700 text-white px-6 py-2 rounded-lg transition-colors"
            >
              Go Back
            </button>
          </div>
        </div>
      </div>
    )
  }

  return (
    <div className="min-h-screen bg-slate-900 py-12">
      <div className="container mx-auto px-4">
        <AdminDashboard
          tournaments={tournaments}
          disputes={disputes}
          users={users}
          matchResults={matchResults}
          currentUser={user}
        />
      </div>
    </div>
  )
}
