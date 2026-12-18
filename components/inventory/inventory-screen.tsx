import { Badge } from "@/components/ui/badge"
import { Card } from "@/components/ui/card"
import { Input } from "@/components/ui/input"
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table"
import { EmptyState, NativeSelect, PageHeader } from "@/components/clinic/fields"
import { Price } from "@/components/clinic/price"
import { PaginationBar } from "@/components/clinic/pagination-bar"
import { DeleteItemButton, ItemDialog, StockDialog } from "@/components/inventory/inventory-dialogs"
import { getCurrentUser } from "@/lib/auth"
import { inventoryPath, inventoryTitle, suggestedCategories } from "@/lib/catalog"
import { clinicClock } from "@/lib/clock"
import { listInventory } from "@/lib/data"
import { expiryState, formatDay } from "@/lib/format"
import { queryString, readQuery } from "@/lib/query"
import { isSupabaseConfigured } from "@/lib/supabase/config"
import type { ItemKind } from "@/lib/types"
import { Button } from "@/components/ui/button"

export async function InventoryScreen({
  kind,
  searchParams,
  description,
}: {
  kind: ItemKind
  searchParams: Promise<Record<string, string | string[] | undefined>>
  description: string
}) {
  if (!isSupabaseConfigured()) return null

  const [query, clock, user] = await Promise.all([readQuery(searchParams), clinicClock(), getCurrentUser()])
  const { items, total, categories } = await listInventory(kind, query, clock)
  const path = inventoryPath(kind)
  const categoryOptions = [...new Set([...suggestedCategories(kind), ...categories])]

  return (
    <div>
      <PageHeader title={inventoryTitle(kind)} description={description}>
        <ItemDialog kind={kind} categories={categoryOptions} />
      </PageHeader>

      <Card className="glass-panel mb-4">
        <form action={path} className="grid gap-3 p-4 md:grid-cols-[minmax(0,1fr)_11rem_12rem_auto]">
          <Input name="q" defaultValue={query.q} placeholder="Search name, brand, or batch" className="h-10 bg-background/70" />
          <NativeSelect name="category" defaultValue={query.category} aria-label="Category">
            <option value="">All categories</option>
            {categoryOptions.map((category) => (
              <option key={category} value={category}>
                {category}
              </option>
            ))}
          </NativeSelect>
          <NativeSelect name="stock" defaultValue={query.stock} aria-label="Stock">
            <option value="all">All stock</option>
            <option value="low">Low stock</option>
            <option value="expiring">Expiring or expired</option>
          </NativeSelect>
          <Button type="submit" className="h-10">
            Search
          </Button>
        </form>
      </Card>

      <Card className="glass-panel overflow-hidden">
        {items.length === 0 ? (
          <EmptyState title="No items match" description="Add a record or clear the filters to see the full list." />
        ) : (
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Item</TableHead>
                <TableHead>Category</TableHead>
                <TableHead>Batch</TableHead>
                <TableHead>Expiry</TableHead>
                <TableHead className="text-right">Stock</TableHead>
                <TableHead className="text-right">Price</TableHead>
                <TableHead className="text-right">Actions</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {items.map((item) => {
                const expiry = expiryState(item.expiry_date, clock.today, clock.soon)
                return (
                  <TableRow
                    key={item.id}
                    className={item.is_low ? "bg-amber-500/10" : expiry === "expired" ? "bg-rose-500/10" : undefined}
                  >
                    <TableCell>
                      <p className="font-medium">{item.name}</p>
                      <p className="text-xs text-muted-foreground">
                        {[item.strength, item.generic_name, item.brand].filter(Boolean).join(" · ") || "—"}
                      </p>
                    </TableCell>
                    <TableCell>{item.category ?? "—"}</TableCell>
                    <TableCell>{item.batch_number ?? "—"}</TableCell>
                    <TableCell>
                      <div className="flex items-center gap-2">
                        {formatDay(item.expiry_date)}
                        {expiry === "expired" ? <Badge variant="destructive">Expired</Badge> : null}
                        {expiry === "soon" ? <Badge variant="outline">Expiring</Badge> : null}
                      </div>
                    </TableCell>
                    <TableCell className="text-right">
                      <div className="flex items-center justify-end gap-2">
                        {item.quantity}
                        {item.is_low ? <Badge className="bg-amber-500/15 text-amber-800 dark:text-amber-200">Low</Badge> : null}
                      </div>
                      <p className="text-xs text-muted-foreground">Min {item.min_stock}</p>
                    </TableCell>
                    <TableCell className="text-right">
                      <Price value={Number(item.selling_price)} />
                    </TableCell>
                    <TableCell>
                      <div className="flex justify-end">
                        <ItemDialog kind={kind} item={item} categories={categoryOptions} />
                        <StockDialog kind={kind} item={item} />
                        {user.role === "admin" ? <DeleteItemButton kind={kind} item={item} /> : null}
                      </div>
                    </TableCell>
                  </TableRow>
                )
              })}
            </TableBody>
          </Table>
        )}
        <PaginationBar
          page={query.page}
          total={total}
          hrefFor={(page) => `${path}${queryString(query, { page: String(page) })}`}
        />
      </Card>
      <p className="mt-3 text-xs text-muted-foreground">{total} records</p>
    </div>
  )
}
