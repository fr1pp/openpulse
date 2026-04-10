import {
  useReactTable,
  getCoreRowModel,
  getSortedRowModel,
  createColumnHelper,
  flexRender,
} from "@tanstack/react-table";
import type { SortingState } from "@tanstack/react-table";
import { Pencil, Trash2, Users, ArrowUpDown, ArrowUp, ArrowDown } from "lucide-react";
import React, { useState } from "react";

import type { PatientListItem } from "@/api/queries/patients";
import { Button } from "@/components/ui/button";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { Tooltip, TooltipContent, TooltipTrigger } from "@/components/ui/tooltip";
import { cn } from "@/lib/utils";

// Module augmentation for TanStack Table meta types
declare module "@tanstack/react-table" {
  // biome-ignore lint: required by TanStack Table's interface signature
  interface ColumnMeta<TData, TValue> {
    className?: string;
    headerClassName?: string;
    thClassName?: string;
  }

  // biome-ignore lint: required by TanStack Table's interface signature
  interface TableMeta<TData> {
    renderName?: (patient: PatientListItem) => React.ReactNode;
    isAdmin?: boolean;
    onEdit?: (patient: PatientListItem) => void;
    onDelete?: (patient: PatientListItem) => void;
  }
}

function formatDOB(dateStr: string): string {
  const date = new Date(dateStr);
  return new Intl.DateTimeFormat("en-US", {
    month: "short",
    day: "numeric",
    year: "numeric",
    timeZone: "UTC",
  }).format(date);
}

// Column helper and definitions are stable — defined outside the component
const columnHelper = createColumnHelper<PatientListItem>();

const columns = [
  columnHelper.accessor((row) => `${row.firstName} ${row.lastName}`, {
    id: "name",
    sortingFn: "alphanumeric",
    header: ({ column }) => {
      const sorted = column.getIsSorted();
      return (
        <Button
          variant="ghost"
          size="sm"
          className="-ml-3 h-8 text-xs font-medium tracking-wide text-muted-foreground uppercase hover:text-foreground"
          onClick={() => column.toggleSorting(sorted === "asc")}
        >
          Name
          {sorted === "asc" ? (
            <ArrowUp className="ml-1.5 size-3.5" />
          ) : sorted === "desc" ? (
            <ArrowDown className="ml-1.5 size-3.5" />
          ) : (
            <ArrowUpDown className="ml-1.5 size-3.5 opacity-50" />
          )}
        </Button>
      );
    },
    cell: ({ getValue, row, table }) => {
      const renderName = table.options.meta?.renderName;
      return (
        <span className="font-medium">{renderName ? renderName(row.original) : getValue()}</span>
      );
    },
    meta: {
      headerClassName: "pl-4",
    },
  }),
  columnHelper.accessor("dateOfBirth", {
    header: "Date of Birth",
    cell: ({ getValue }) => <span className="tabular-nums">{formatDOB(getValue())}</span>,
    meta: {
      className: "hidden sm:table-cell text-muted-foreground",
      headerClassName: "hidden sm:table-cell",
    },
  }),
  columnHelper.accessor("gender", {
    header: "Gender",
    cell: ({ getValue }) => getValue(),
    meta: {
      className: "hidden sm:table-cell capitalize text-muted-foreground",
      headerClassName: "hidden sm:table-cell",
    },
  }),
  columnHelper.accessor("primaryCondition", {
    header: "Primary Condition",
    cell: ({ getValue }) => {
      const val = getValue();
      return val ?? <span className="text-muted-foreground/40">—</span>;
    },
    meta: {
      className: "hidden md:table-cell text-muted-foreground",
      headerClassName: "hidden md:table-cell",
    },
  }),
  columnHelper.display({
    id: "actions",
    header: "Actions",
    cell: ({ row, table }) => {
      const { isAdmin, onEdit, onDelete } = table.options.meta ?? {};
      const patient = row.original;
      return (
        <div className="flex items-center justify-end gap-1">
          <Tooltip>
            <TooltipTrigger asChild>
              <Button
                variant="ghost"
                size="icon"
                className="size-8 text-muted-foreground/60 opacity-0 transition-all duration-150 group-hover:opacity-100 hover:bg-accent hover:text-foreground focus-visible:opacity-100"
                onClick={() => onEdit?.(patient)}
              >
                <Pencil className="size-3.5" />
                <span className="sr-only">
                  Edit {patient.firstName} {patient.lastName}
                </span>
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
                  className="size-8 text-muted-foreground/60 opacity-0 transition-all duration-150 group-hover:opacity-100 hover:bg-destructive/10 hover:text-destructive focus-visible:opacity-100"
                  onClick={() => onDelete?.(patient)}
                >
                  <Trash2 className="size-3.5" />
                  <span className="sr-only">
                    Delete {patient.firstName} {patient.lastName}
                  </span>
                </Button>
              </TooltipTrigger>
              <TooltipContent>Delete patient</TooltipContent>
            </Tooltip>
          )}
        </div>
      );
    },
    meta: {
      className: "pr-3",
      headerClassName: "text-right pr-3",
    },
  }),
];

interface PatientTableProps {
  patients: PatientListItem[];
  isAdmin: boolean;
  onEdit: (patient: PatientListItem) => void;
  onDelete: (patient: PatientListItem) => void;
  renderName?: (patient: PatientListItem) => React.ReactNode;
}

export function PatientTable({
  patients,
  isAdmin,
  onEdit,
  onDelete,
  renderName,
}: PatientTableProps) {
  const [sorting, setSorting] = useState<SortingState>([]);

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
  });

  if (patients.length === 0) {
    return (
      <div className="flex flex-col items-center justify-center gap-3 py-24" aria-live="polite">
        <Users className="size-8 text-muted-foreground/45" />
        <div className="space-y-1 text-center">
          <p className="text-sm font-medium text-foreground/90">No patients yet</p>
          <p className="text-xs text-muted-foreground">Add a patient record to get started</p>
        </div>
      </div>
    );
  }

  return (
    <>
      <div className="sm:hidden">
        <div className="divide-y divide-border/60">
          {table.getRowModel().rows.map((row) => {
            const patient = row.original;

            return (
              <div key={row.id} className="space-y-3 px-4 py-4">
                <div className="flex items-start justify-between gap-3">
                  <div className="min-w-0 space-y-1">
                    <div className="truncate text-sm font-medium text-foreground">
                      {renderName
                        ? renderName(patient)
                        : `${patient.firstName} ${patient.lastName}`}
                    </div>
                    <div className="space-y-1 text-xs text-muted-foreground">
                      <p>
                        <span className="font-medium text-foreground/80">DOB:</span>{" "}
                        <span className="tabular-nums">{formatDOB(patient.dateOfBirth)}</span>
                      </p>
                      <p>
                        <span className="font-medium text-foreground/80">Gender:</span>{" "}
                        <span className="capitalize">{patient.gender}</span>
                      </p>
                      <p>
                        <span className="font-medium text-foreground/80">Condition:</span>{" "}
                        {patient.primaryCondition ?? (
                          <span className="text-muted-foreground/40">—</span>
                        )}
                      </p>
                    </div>
                  </div>

                  <div className="flex shrink-0 items-center gap-1">
                    <Tooltip>
                      <TooltipTrigger asChild>
                        <Button
                          variant="ghost"
                          size="icon"
                          className="size-8 text-muted-foreground/80 hover:bg-accent hover:text-foreground"
                          onClick={() => onEdit(patient)}
                        >
                          <Pencil className="size-3.5" />
                          <span className="sr-only">
                            Edit {patient.firstName} {patient.lastName}
                          </span>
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
                            className="size-8 text-muted-foreground/80 hover:bg-destructive/10 hover:text-destructive"
                            onClick={() => onDelete(patient)}
                          >
                            <Trash2 className="size-3.5" />
                            <span className="sr-only">
                              Delete {patient.firstName} {patient.lastName}
                            </span>
                          </Button>
                        </TooltipTrigger>
                        <TooltipContent>Delete patient</TooltipContent>
                      </Tooltip>
                    )}
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      </div>

      <div className="hidden sm:block">
        <Table aria-label="Patient records">
          <TableHeader>
            {table.getHeaderGroups().map((headerGroup) => (
              <TableRow
                key={headerGroup.id}
                className="border-b border-border/60 hover:bg-transparent"
              >
                {headerGroup.headers.map((header) => (
                  <TableHead
                    key={header.id}
                    className={cn(
                      "h-11 text-xs font-medium tracking-wide text-muted-foreground uppercase",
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
              <TableRow key={row.id} className="group h-12">
                {row.getVisibleCells().map((cell) => (
                  <TableCell
                    key={cell.id}
                    className={cn(
                      "py-3",
                      cell.column.id === "name" && "pl-4",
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
      </div>
    </>
  );
}
