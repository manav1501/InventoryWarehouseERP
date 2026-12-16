import {
  flexRender,
  getCoreRowModel,
  getFilteredRowModel,
  getPaginationRowModel,
  getSortedRowModel,
  useReactTable,
  type ColumnDef,
  type SortingState,
  type VisibilityState,
} from '@tanstack/react-table'
import { ArrowDown, ArrowUp } from 'lucide-react'
import { useEffect, useMemo, useState } from 'react'
import { Button } from '@/components/ui/button'
import { TextInput } from '@/components/ui/field'
import { Menu, MenuItem } from '@/components/ui/overlay'
import { EmptyState } from '@/components/common/chrome'
import { exportTable } from '@/lib/export/exportData'
import { cn } from '@/lib/cn'

interface DataTableProps<T> {
  data: T[]
  columns: ColumnDef<T, unknown>[]
  searchPlaceholder?: string
  getRowId: (row: T) => string
  onRowClick?: (row: T) => void
  exportName?: string
  canExport?: boolean
  toExport?: (row: T) => Record<string, string | number>
  emptyTitle?: string
  emptyBody?: string
  toolbar?: React.ReactNode
  selectable?: boolean
  bulkActions?: (ids: string[]) => React.ReactNode
}

function useNarrowTable() {
  const [narrow, setNarrow] = useState(() => (typeof window !== 'undefined' ? window.matchMedia('(max-width: 1023px)').matches : false))
  useEffect(() => {
    const mq = window.matchMedia('(max-width: 1023px)')
    const onChange = () => setNarrow(mq.matches)
    onChange()
    mq.addEventListener('change', onChange)
    return () => mq.removeEventListener('change', onChange)
  }, [])
  return narrow
}

export function DataTable<T>({
  data,
  columns,
  searchPlaceholder = 'Search',
  getRowId,
  onRowClick,
  exportName = 'stockflow-export',
  canExport,
  toExport,
  emptyTitle = 'No records in this view',
  emptyBody = 'Refine search or filters, or create a record to populate this list.',
  toolbar,
  selectable,
  bulkActions,
}: DataTableProps<T>) {
  const narrow = useNarrowTable()
  const [sorting, setSorting] = useState<SortingState>([])
  const [globalFilter, setGlobalFilter] = useState('')
  const [columnVisibility, setColumnVisibility] = useState<VisibilityState>({})
  const [rowSelection, setRowSelection] = useState({})
  const [userHid, setUserHid] = useState(false)

  const cols = useMemo(() => {
    if (!selectable) return columns
    const selectCol: ColumnDef<T, unknown> = {
      id: '_select',
      header: ({ table }) => (
        <input
          aria-label="Select all rows"
          type="checkbox"
          checked={table.getIsAllPageRowsSelected()}
          onChange={table.getToggleAllPageRowsSelectedHandler()}
        />
      ),
      cell: ({ row }) => (
        <input
          aria-label="Select row"
          type="checkbox"
          checked={row.getIsSelected()}
          onClick={(e) => e.stopPropagation()}
          onChange={row.getToggleSelectedHandler()}
        />
      ),
      enableSorting: false,
    }
    return [selectCol, ...columns]
  }, [columns, selectable])

  useEffect(() => {
    if (userHid) return
    const leafIds = cols.map((c) => ('id' in c && c.id ? String(c.id) : 'accessorKey' in c && c.accessorKey ? String(c.accessorKey) : '')).filter(Boolean)
    const priority = leafIds.filter((id) => id !== '_select')
    if (!narrow) {
      setColumnVisibility((prev) => {
        const next = { ...prev }
        for (const id of priority) delete next[id]
        return next
      })
      return
    }
    const keep = new Set(priority.slice(0, 3))
    const next: VisibilityState = {}
    for (const id of priority) {
      if (!keep.has(id)) next[id] = false
    }
    setColumnVisibility(next)
  }, [narrow, cols, userHid])

  const table = useReactTable({
    data,
    columns: cols,
    state: { sorting, globalFilter, columnVisibility, rowSelection },
    onSortingChange: setSorting,
    onGlobalFilterChange: setGlobalFilter,
    onColumnVisibilityChange: (updater) => {
      setUserHid(true)
      setColumnVisibility(updater)
    },
    onRowSelectionChange: setRowSelection,
    getRowId: (row) => getRowId(row),
    getCoreRowModel: getCoreRowModel(),
    getSortedRowModel: getSortedRowModel(),
    getFilteredRowModel: getFilteredRowModel(),
    getPaginationRowModel: getPaginationRowModel(),
    globalFilterFn: 'includesString',
    initialState: { pagination: { pageSize: 12 } },
  })

  const selected = table.getSelectedRowModel().rows.map((r) => r.id)
  const filtered = table.getFilteredRowModel().rows.map((r) => r.original)

  return (
    <div className="sf-content-auto sf-surface sf-surface--lg">
      <div className="flex items-center gap-2.5 overflow-x-auto border-b border-border/80 px-4 py-3.5 sm:px-5">
        <TextInput
          value={globalFilter}
          onChange={(e) => setGlobalFilter(e.target.value)}
          placeholder={searchPlaceholder}
          aria-label={searchPlaceholder}
          className="w-[min(100%,18rem)] min-w-[12rem] shrink-0"
        />
        {toolbar ? <div className="flex shrink-0 items-center gap-2">{toolbar}</div> : null}
        <div className="ml-auto flex shrink-0 items-center gap-2">
          <Menu
            trigger={
              <Button type="button" variant="outline" size="sm">
                Columns
              </Button>
            }
          >
            {table.getAllLeafColumns().filter((c) => c.id !== '_select').map((column) => (
              <MenuItem key={column.id} onSelect={(event) => event.preventDefault()}>
                <label className="flex items-center gap-2">
                  <input
                    type="checkbox"
                    checked={column.getIsVisible()}
                    onChange={column.getToggleVisibilityHandler()}
                  />
                  {column.id}
                </label>
              </MenuItem>
            ))}
          </Menu>
          {canExport && toExport ? (
            <>
              <Button type="button" variant="outline" size="sm" onClick={() => exportTable(exportName, filtered.map(toExport), 'csv')}>
                CSV
              </Button>
              <Button type="button" variant="outline" size="sm" onClick={() => exportTable(exportName, filtered.map(toExport), 'xlsx')}>
                Excel
              </Button>
            </>
          ) : null}
        </div>
      </div>
      {selectable && selected.length > 0 && bulkActions ? (
        <div className="flex items-center gap-3 border-b border-border bg-secondary/5 px-4 py-2.5 text-sm sm:px-5">
          <span className="font-semibold text-secondary">{selected.length} selected</span>
          {bulkActions(selected)}
        </div>
      ) : null}
      <div className="overflow-auto">
        <table className="w-full min-w-[320px] border-collapse text-left text-[13px] lg:min-w-[720px]">
          <thead className="sticky top-0 z-[1] bg-[color-mix(in_srgb,var(--sf-bg-muted)_55%,var(--sf-surface))] backdrop-blur-sm">
            {table.getHeaderGroups().map((group) => (
              <tr key={group.id}>
                {group.headers.map((header) => {
                  const sorted = header.column.getIsSorted()
                  const ariaSort = sorted === 'asc' ? 'ascending' : sorted === 'desc' ? 'descending' : header.column.getCanSort() ? 'none' : undefined
                  return (
                    <th
                      key={header.id}
                      scope="col"
                      aria-sort={ariaSort}
                      className="border-b border-border px-4 py-3 text-[11px] font-semibold uppercase tracking-[0.12em] text-muted-foreground"
                    >
                      {header.isPlaceholder ? null : header.column.getCanSort() ? (
                        <button type="button" className="inline-flex items-center gap-1" onClick={header.column.getToggleSortingHandler()}>
                          {flexRender(header.column.columnDef.header, header.getContext())}
                          <span aria-hidden className="inline-flex">
                            {sorted === 'asc' ? <ArrowUp size={12} /> : sorted === 'desc' ? <ArrowDown size={12} /> : null}
                          </span>
                        </button>
                      ) : (
                        flexRender(header.column.columnDef.header, header.getContext())
                      )}
                    </th>
                  )
                })}
              </tr>
            ))}
          </thead>
          <tbody>
            {table.getRowModel().rows.length === 0 ? (
              <tr>
                <td colSpan={cols.length}>
                  <EmptyState title={emptyTitle} body={emptyBody} />
                </td>
              </tr>
            ) : (
              table.getRowModel().rows.map((row) => (
                <tr
                  key={row.id}
                  tabIndex={onRowClick ? 0 : undefined}
                  role={onRowClick ? 'link' : undefined}
                  onClick={() => onRowClick?.(row.original)}
                  onKeyDown={(event) => {
                    if (!onRowClick) return
                    if (event.key === 'Enter' || event.key === ' ') {
                      event.preventDefault()
                      onRowClick(row.original)
                    }
                  }}
                  className={cn(
                    'border-b border-border/80 last:border-0 transition-colors hover:bg-muted/55',
                    onRowClick && 'cursor-pointer focus-visible:bg-muted/70 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-ring',
                  )}
                  style={{ height: 'var(--row)' }}
                >
                  {row.getVisibleCells().map((cell) => (
                    <td key={cell.id} className={cn('px-4 py-1', cell.column.id.match(/qty|price|total|value|amount|onHand|available|paid/) && 'text-right tabular')}>
                      {flexRender(cell.column.columnDef.cell, cell.getContext())}
                    </td>
                  ))}
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>
      <div className="flex flex-col gap-2.5 border-t border-border/80 bg-muted/25 px-4 py-3 text-xs text-secondary-text sm:flex-row sm:items-center sm:justify-between sm:px-5">
        <span>
          {table.getFilteredRowModel().rows.length} rows · page {table.getState().pagination.pageIndex + 1} of {Math.max(table.getPageCount(), 1)}
        </span>
        <div className="flex flex-wrap items-center gap-2">
          <label className="flex items-center gap-1">
            Show
            <select
              aria-label="Rows per page"
              className="sf-select h-8 rounded-md border border-border bg-card py-0 pl-2 text-xs"
              value={table.getState().pagination.pageSize}
              onChange={(e) => table.setPageSize(Number(e.target.value))}
            >
              {[12, 25, 50].map((n) => (
                <option key={n} value={n}>{n}</option>
              ))}
            </select>
          </label>
          <Button type="button" variant="outline" size="sm" disabled={!table.getCanPreviousPage()} onClick={() => table.previousPage()}>
            Previous
          </Button>
          <Button type="button" variant="outline" size="sm" disabled={!table.getCanNextPage()} onClick={() => table.nextPage()}>
            Next
          </Button>
        </div>
      </div>
    </div>
  )
}
