import { Trash2 } from "lucide-react"
import { toast } from "sonner"
import { SidebarMenu, SidebarMenuButton, SidebarMenuItem } from "@/components/ui/sidebar"
import { db } from "@/db/db"

/**
 * DEV ONLY: wipes the local Dexie database (IndexedDB) and reloads the app.
 * On the next load the app pulls fresh data from Supabase, so if you cleared
 * your test data there, you now get a true clean slate here too.
 *
 * Renders nothing in production builds (Vercel), so the family never sees it.
 * Your login session is kept, so you stay signed in.
 */
export function DevResetButton() {
  if (!import.meta.env.DEV) return null

  async function handleReset() {
    const ok = window.confirm(
      "Delete ALL local data in this browser?\n\n" +
        "Anything not yet synced to Supabase will be lost. " +
        "Synced data will come back on the next load."
    )
    if (!ok) return

    try {
      await db.delete() // closes the connection, then deletes the 'oyug_store' database
      toast.success("Local data cleared. Reloading...")
      setTimeout(() => window.location.reload(), 400)
    } catch (err) {
      console.error("Dev reset failed:", err)
      toast.error("Could not clear local data. Check the console.")
    }
  }

  return (
    <SidebarMenu>
      <SidebarMenuItem>
        <SidebarMenuButton
          onClick={handleReset}
          tooltip="Reset local data (dev only)"
          className="text-destructive hover:text-destructive"
        >
          <Trash2 />
          <span>Reset local data (dev)</span>
        </SidebarMenuButton>
      </SidebarMenuItem>
    </SidebarMenu>
  )
}