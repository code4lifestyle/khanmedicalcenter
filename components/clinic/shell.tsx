"use client"

import { LayoutDashboard, LogOut, Menu, Pill, PillBottle } from "lucide-react"
import Link from "next/link"
import { usePathname } from "next/navigation"
import { useEffect, useState } from "react"
import { toast } from "sonner"

import { signOut } from "@/actions/auth"
import { BrandMark, brandName } from "@/components/brand/logo"
import { LowStockNotice } from "@/components/clinic/low-stock-notice"
import { StockValueNotice } from "@/components/clinic/stock-value-notice"
import { StockRing } from "@/components/tracker/stock-ring"
import { ThemeToggle } from "@/components/theme-toggle"
import { Button } from "@/components/ui/button"
import { Sheet, SheetContent, SheetTitle, SheetTrigger } from "@/components/ui/sheet"
import type { LowStockItem, StockPrices } from "@/lib/tracker"
import type { CurrentUser } from "@/lib/types"
import { cn } from "@/lib/utils"

const welcomedKey = "km-welcomed"

const links = [
  { href: "/dashboard", label: "Dashboard", icon: LayoutDashboard, exact: true },
  { href: "/medicines", label: "Add medicine", icon: Pill },
  { href: "/sales", label: "Sell medicine", icon: PillBottle },
]

function SideNav({ onNavigate }: { onNavigate?: () => void }) {
  const pathname = usePathname()

  return (
    <div className="flex h-full flex-col text-sidebar-foreground">
      <Link href="/dashboard" className="flex items-center gap-3 px-5 py-6" onClick={onNavigate}>
        <BrandMark />
        <span>
          <span className="block text-sm leading-tight">{brandName}</span>
          <span className="block text-xs">Inventory and profit</span>
        </span>
      </Link>
      <nav className="flex flex-1 flex-col gap-1 px-3">
        {links.map((link) => {
          const active = link.exact ? pathname === link.href : pathname === link.href || pathname.startsWith(`${link.href}/`)
          const Icon = link.icon
          return (
            <Link
              key={link.href}
              href={link.href}
              onClick={onNavigate}
              className={cn(
                "flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm transition-colors",
                active ? "bg-sidebar-accent font-medium" : "hover:bg-sidebar-accent",
              )}
            >
              <Icon className="size-4" />
              {link.label}
            </Link>
          )
        })}
      </nav>
    </div>
  )
}

export function AppShell({
  user,
  lowStock,
  prices,
  children,
}: {
  user: CurrentUser
  lowStock: LowStockItem[]
  prices: StockPrices
  children: React.ReactNode
}) {
  const [open, setOpen] = useState(false)
  const greeting = user.name.trim() || "there"

  useEffect(() => {
    if (sessionStorage.getItem(welcomedKey) === user.id) return
    sessionStorage.setItem(welcomedKey, user.id)
    toast.success(`Welcome back, ${greeting}`)
  }, [user.id, greeting])

  return (
    <div className="clinic-shell min-h-svh lg:grid lg:grid-cols-[17rem_minmax(0,1fr)]">
      <aside className="no-print sticky top-0 hidden h-svh border-r border-sidebar-border bg-sidebar lg:block">
        <SideNav />
      </aside>
      <div className="min-w-0">
        <header className="no-print sticky top-0 z-30 flex items-center justify-between gap-3 border-b border-border/70 bg-background/80 px-4 py-3 backdrop-blur-xl md:px-8">
          <div className="flex items-center gap-2">
            <Sheet open={open} onOpenChange={setOpen}>
              <SheetTrigger
                render={<Button variant="outline" size="icon" className="lg:hidden" aria-label="Open menu" />}
              >
                <Menu />
              </SheetTrigger>
              <SheetContent side="left" className="w-72 bg-sidebar p-0 text-sidebar-foreground sm:max-w-xs">
                <SheetTitle className="sr-only">Menu</SheetTitle>
                <SideNav onNavigate={() => setOpen(false)} />
              </SheetContent>
            </Sheet>
            <p className="text-sm leading-tight lg:hidden">{brandName}</p>
          </div>
          <div className="flex items-center gap-2">
            <div className="hidden text-right sm:block">
              <p className="text-sm leading-none tracking-wide">{user.name}</p>
              <p className="mt-1 text-xs capitalize text-muted-foreground">{user.role}</p>
            </div>
            <ThemeToggle />
            <form
              action={signOut}
              onSubmit={() => sessionStorage.removeItem(welcomedKey)}
            >
              <Button type="submit" variant="outline">
                <LogOut />
                <span className="hidden sm:inline">Sign out</span>
              </Button>
            </form>
          </div>
        </header>
        <LowStockNotice items={lowStock} />
        <StockValueNotice value={prices.cost} />
        <div className="no-print border-b border-border/70 px-4 py-3 lg:hidden">
          <StockRing cost={prices.cost} sell={prices.sell} axes={prices.axes} />
        </div>
        <main className="px-4 py-5 md:px-8 md:py-7">{children}</main>
      </div>
    </div>
  )
}
