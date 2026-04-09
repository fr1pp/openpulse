import React, { useState } from 'react'
import {
  useReactTable,
  getCoreRowModel,
  getSortedRowModel,
  createColumnHelper,
  flexRender,
} from '@tanstack/react-table'
import type { SortingState } from '@tanstack/react-table'
import { Pencil, Trash2, Users, ArrowUpDown, ArrowUp, ArrowDown } from 'lucide-react'
import type { PatientListItem } from '@/api/queries/patients'
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table'
import { Button } from '@/components/ui/button'
import {
  Tooltip,
  TooltipContent,
  TooltipTrigger,
} from '@/components/ui/tooltip'
import { cn } from '@/lib/utils'

// Module augmentation for TanStack Table meta types
declare module '@tanstack/react-table' {
  // biome-ignore lint: required by TanStack Table's interface signature
  interface ColumnMeta<TData, TValue> {
    className?: string
    headerClassName?: string
    thClassName?: string
  }

  // biome-ignore lint: required by TanStack Table's interface signature
  interface TableMeta<TData> {
    renderName?: (patient: PatientListItem) => React.ReactNode
    isAdmin?: boolean
    onEdit?: (patient: PatientListItem) => void
    onDelete?: (patient: PatientListItem) => void
  }
}

function formatDOB(dateStr: string): string {
  const date = new Date(dateStr)
  return new Intl.DateTimeFormat('en-US', {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
    timeZone: 'UTC',
  }).format(date)
}

// Column helper and definitions are stable — defined outside the component
const columnHelper = createColumnHelper<PatientListItem>()

const columns = [
  columnHelper.accessor(
    (row) => `${row.firstName} ${row.lastName}`,
    {
      id: 'name',
      sortingFn: 'alphanumeric',
      header: ({ column }) => {
        const sorted = column.getIsSorted()
        return (
          <Button
            variant="ghost"
            size="sm"
            className="-ml-3 h-8 text-muted-foreground font-medium text-xs uppercase tracking-wide hover:text-foreground"
            onClick={() => column.toggleSorting(sorted === 'asc')}
          >
            Name
            {sorted === 'asc' ? (
              <ArrowUp className="ml-1.5 size-3.5" />
            ) : sorted === 'desc' ? (
              <ArrowDown className="ml-1.5 size-3.5" />
            ) : (
              <ArrowUpDown className="ml-1.5 size-3.5 opacity-50" />
            )}
          </Button>
        )
      },
      cell: ({ getValue, row, table }) => {
        const renderName = table.options.meta?.renderName
        return (
          <span className="font-medium">
            {renderName ? renderName(row.original) : getValue()}
          </span>
        )
      },
      meta: {
        headerClassName: 'pl-1',
      },
    }
  ),
  columnHelper.accessor('dateOfBirth', {
    header: 'Date of Birth',
    cell: ({ getValue }) => (
      <span className="tabular-nums">{formatDOB(getValue())}</span>
    ),
    meta: {
      className: 'hidden sm:table-cell text-muted-foreground',
      headerClassName: 'hidden sm:table-cell',
    },
  }),
  columnHelper.accessor('gender', {
    header: 'Gender',
    cell: ({ getValue }) => getValue(),
    meta: {
      className: 'hidden sm:table-cell capitalize text-muted-foreground',
      headerClassName: 'hidden sm:table-cell',
    },
  }),
  columnHelper.accessor('primaryCondition', {
    header: 'Primary Condition',
    cell: ({ getValue }) => {
      const val = getValue()
      return val ?? <span className="text-muted-foreground/40">—</span>
    },
    meta: {
      className: 'hidden md:table-cell text-muted-foreground',
      headerClassName: 'hidden md:table-cell',
    },
  }),
  columnHelper.display({
    id: 'actions',
    header: 'Actions',
    cell: ({ row, table }) => {
      const { isAdmin, onEdit, onDelete } = table.options.meta ?? {}
      const patient = row.original
      return (
        <div className="flex items-center gap-1 justify-end">
          <Tooltip>
            <TooltipTrigger asChild>
              <Button
                variant="ghost"
                size="icon"
                className="size-8 text-muted-foreground/60 hover:text-foreground hover:bg-accent opacity-0 group-hover:opacity-100 focus-visible:opacity-100 transition-all duration-150"
                onClick={() => onEdit?.(patient)}
              >
                <Pencil className="size-3.5" />
                <span className="sr-only">Edit {patient.firstName} {patient.lastName}</span>
              </Button>
            </TooltipTrigger>
            <TooltipContent>Edit patient</TooltipContent>
          </Tooltip>
          {isAdmin && (
            <Tooltip>
              <TooltipTrigger asChild>
                <Button
                  variant="ghost"
                  size="icon"
                  className="size-8 text-muted-foreground/60 hover:text-destructive hover:bg-destructive/10 opacity-0 group-hover:opacity-100 focus-visible:opacity-100 transition-all duration-150"
                  onClick={() => onDelete?.(patient)}
                >
                  <Trash2 className="size-3.5" />
                  <span className="sr-only">Delete {patient.firstName} {patient.lastName}</span>
                </Button>
              </TooltipTrigger>
              <TooltipContent>Delete patient</TooltipContent>
            </Tooltip>
          )}
        </div>
      )
    },
    meta: {
      className: 'pr-3',
      headerClassName: 'text-right pr-3',
    },
  }),
]

interface PatientTableProps {
  patients: PatientListItem[]
  isAdmin: boolean
  onEdit: (patient: PatientListItem) => void
  onDelete: (patient: PatientListItem) => void
  renderName?: (patient: PatientListItem) => React.ReactNode
}

export function PatientTable({ patients, isAdmin, onEdit, onDelete, renderName }: PatientTableProps) {
  const [sorting, setSorting] = useState<SortingState>([])

  const table = useReactTable({
    data: patients,
    columns,
    state: { sorting },
    onSortingChange: setSorting,
    getCoreRowModel: getCoreRowModel(),
    getSortedRowModel: getSortedRowModel(),
    meta: {
      renderName,
      isAdmin,
      onEdit,
      onDelete,
    },
  })

  if (patients.length === 0) {
    return (
      <div className="flex flex-col items-center justify-center py-20 gap-2.5" role="status" aria-label="No patients">
        <Users className="size-8 text-muted-foreground/40" />
        <div className="text-center space-y-1">
          <p className="text-sm font-medium text-foreground/70">No patients yet</p>
          <p className="text-xs text-muted-foreground">Add a patient record to get started</p>
        </div>
      </div>
    )
  }

  return (
    <Table aria-label="Patient records">
      <TableHeader>
        {table.getHeaderGroups().map((headerGroup) => (
          <TableRow key={headerGroup.id} className="hover:bg-transparent">
            {headerGroup.headers.map((header) => (
              <TableHead
                key={header.id}
                className={cn(
                  'text-muted-foreground font-medium text-xs uppercase tracking-wide',
                  header.column.columnDef.meta?.headerClassName
                )}
              >
                {header.isPlaceholder
                  ? null
                  : flexRender(header.column.columnDef.header, header.getContext())}
              </TableHead>
            ))}
          </TableRow>
        ))}
      </TableHeader>
      <TableBody>
        {table.getRowModel().rows.map((row) => (
          <TableRow key={row.id} className="group">
            {row.getVisibleCells().map((cell) => (
              <TableCell
                key={cell.id}
                className={cn(
                  cell.column.id === 'name' && 'pl-4',
                  cell.column.columnDef.meta?.className
                )}
              >
                {flexRender(cell.column.columnDef.cell, cell.getContext())}
              </TableCell>
            ))}
          </TableRow>
        ))}
      </TableBody>
    </Table>
  )
}
