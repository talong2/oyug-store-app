import { ChevronsUpDown, LogOut, User, RefreshCw, CircleCheck, CircleAlert } from "lucide-react"
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu"
import {
  SidebarMenu,
  SidebarMenuButton,
  SidebarMenuItem,
  useSidebar,
} from "@/components/ui/sidebar"
import { useSyncStatus } from "@/sync/services/useSyncStatus"
import { formatDistanceToNow } from "date-fns"

type User = {
  name: string
  email: string
  avatar: string
}

function SyncIndicator() {
  const { lastSyncedAt, syncStatus } = useSyncStatus()

  if (syncStatus === "syncing") {
    return (
      <span className="flex items-center gap-1 text-[10px] text-muted-foreground">
        <RefreshCw className="size-2.5 animate-spin" />
        Syncing…
      </span>
    )
  }

  if (syncStatus === "error") {
    return (
      <span className="flex items-center gap-1 text-[10px] text-red-500">
        <CircleAlert className="size-2.5" />
        Sync failed
      </span>
    )
  }

  if (lastSyncedAt) {
    return (
      <span className="flex items-center gap-1 text-[10px] text-muted-foreground">
        <CircleCheck className="size-2.5 text-emerald-500" />
        Synced {formatDistanceToNow(lastSyncedAt, { addSuffix: true })}
      </span>
    )
  }

  return null
}

export function NavUser({ user }: { user: User }) {
  const { isMobile } = useSidebar()

  return (
    <SidebarMenu>
      <SidebarMenuItem>
        <DropdownMenu>
          <DropdownMenuTrigger asChild>
            <SidebarMenuButton size="lg">
              <div className="flex aspect-square size-8 items-center justify-center rounded-full bg-primary text-primary-foreground text-xs font-semibold">
                {user.avatar}
              </div>
              <div className="grid flex-1 text-left text-sm leading-tight">
                <span className="font-semibold truncate">{user.name}</span>
                <SyncIndicator />
              </div>
              <ChevronsUpDown className="ml-auto size-4" />
            </SidebarMenuButton>
          </DropdownMenuTrigger>
          <DropdownMenuContent
            side={isMobile ? "bottom" : "right"}
            align="end"
          >
            <DropdownMenuItem>
              <User className="mr-2 size-4" />
              Profile
            </DropdownMenuItem>
            <DropdownMenuItem>
              <LogOut className="mr-2 size-4" />
              Log out
            </DropdownMenuItem>
          </DropdownMenuContent>
        </DropdownMenu>
      </SidebarMenuItem>
    </SidebarMenu>
  )
}