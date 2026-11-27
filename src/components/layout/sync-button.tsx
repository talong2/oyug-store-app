import { RefreshCw } from "lucide-react"
import { toast } from "sonner"
import { SidebarMenu, SidebarMenuButton, SidebarMenuItem } from "@/components/ui/sidebar"
import { getSyncSnapshot, syncAll } from "@/sync/services/sync.service"
import { useSyncStatus } from "@/sync/services/useSyncStatus"

/**
 * "Sync now" button. Safe to show in production: it just runs the same
 * syncAll() the app already runs on startup, on reconnect, and after a sale.
 */
export function SyncButton() {
  const { syncStatus } = useSyncStatus()
  const isSyncing = syncStatus === "syncing"

  async function handleSync() {
    if (!navigator.onLine) {
      toast.error("You're offline. Changes will sync when the internet is back.")
      return
    }
    await syncAll()
    // syncAll shows its own error toast on failure, so only confirm success here.
    if (getSyncSnapshot().syncStatus === "success") {
      toast.success("Everything is up to date")
    }
  }

  return (
    <SidebarMenu>
      <SidebarMenuItem>
        <SidebarMenuButton onClick={handleSync} disabled={isSyncing} tooltip="Sync now">
          <RefreshCw className={isSyncing ? "animate-spin" : ""} />
          <span>{isSyncing ? "Syncing…" : "Sync now"}</span>
        </SidebarMenuButton>
      </SidebarMenuItem>
    </SidebarMenu>
  )
}