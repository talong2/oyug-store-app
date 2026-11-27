import {
  Sidebar,
  SidebarContent,
  SidebarFooter,
  SidebarHeader,
  SidebarMenu,
  SidebarMenuButton,
  SidebarMenuItem,
  SidebarRail,
} from "@/components/ui/sidebar"
import {
  LayoutDashboard,
  Package,
  ShoppingCart,
  Users,
  BarChart2,
  Settings,
} from "lucide-react"
import { Link } from "@tanstack/react-router"
import { NavMain } from "./nav-main"
import { NavUser } from "./nav-user"
import { DevResetButton } from "./dev-reset-button"
import { SyncButton } from "./sync-button"

const data = {
  navMain: [
    {
      groupName: "Overview",
      groupItems: [
        {
          title: "Dashboard",
          url: ".",
          icon: LayoutDashboard,
          isActive: true,
          items: [
            { title: "Home", url: "/" },
          ],
        },
      ],
    },
    {
      groupName: "Store",
      groupItems: [
        {
          title: "Products",
          url: ".",
          icon: Package,
          isActive: true,
          items: [
            { title: "All Products", url: "/pages/products" },
            { title: "Inventory", url: "/pages/products/inventory/inventory" },
          ],
        },
        {
          title: "People",
          url: ".",
          icon: Users,
          isActive: true,
          items: [
            { title: "Suppliers", url: "/suppliers" },
            { title: "Credit Customers", url: "/credit-customers" },
          ],
        },
      ],
    },
    {
      groupName: "Reports",
      groupItems: [
        {
          title: "Sales",
          url: ".",
          icon: ShoppingCart,
          isActive: true,
          items: [
            { title: "All Sales", url: "/pages/sales" },
            { title: "All Expenses", url: "/pages/expenses" },
          ],
        },
        {
          title: "Reports",
          url: ".",
          icon: BarChart2,
          isActive: true,
          items: [
            { title: "Financial Summary", url: "/pages/reports" },
          ],
        },
      ],
    },
    {
      groupName: "Settings",
      groupItems: [
        {
          title: "Settings",
          url: ".",
          icon: Settings,
          isActive: true,
          items: [
            { title: "General", url: "/settings" },
            { title: "Users", url: "/settings/users" },
          ],
        },
      ],
    },
  ],
}

const user = {
  name: "Username",
  email: "user@oyugstore.com",
  avatar: "US",
}

export function AppSidebar() {
  return (
    <Sidebar collapsible="icon">
      <SidebarHeader>
        <SidebarMenu>
          <SidebarMenuItem>
            <SidebarMenuButton size="lg">
              <Link to="/" className="flex items-center gap-2">
                <div className="flex aspect-square size-8 items-center justify-center rounded-lg bg-primary text-primary-foreground font-bold text-sm">
                  O
                </div>
                <div className="flex flex-col items-start leading-none mb-0 pb-0">
                  <span className="font-bold text-lg">Oyug Store</span>
                  <span className="text-sm text-muted-foreground">Admin Panel</span>
                </div>
              </Link>
            </SidebarMenuButton>
          </SidebarMenuItem>
        </SidebarMenu>
      </SidebarHeader>

      <SidebarContent>
        <NavMain navGroups={data.navMain} />
      </SidebarContent>

      <SidebarFooter>
        <SyncButton />
        <DevResetButton />
        <NavUser user={user} />
      </SidebarFooter>

      <SidebarRail />
    </Sidebar>
  )
}