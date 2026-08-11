import { useSyncExternalStore } from "react"
import { subscribeSyncStatus, getSyncSnapshot } from "@/sync/services/sync.service"

export function useSyncStatus() {
  return useSyncExternalStore(subscribeSyncStatus, getSyncSnapshot)
}