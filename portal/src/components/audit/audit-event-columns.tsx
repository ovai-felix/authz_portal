"use client";

import { ColumnDef } from "@tanstack/react-table";
import { AuditEvent } from "@/types/api";
import { Badge } from "@/components/ui/badge";
import { formatDate, truncateId } from "@/lib/utils";
import { AuditHashIndicator } from "./audit-hash-indicator";

export const auditEventColumns: ColumnDef<AuditEvent>[] = [
  {
    accessorKey: "created_at",
    header: "Timestamp",
    cell: ({ row }) => (
      <span className="whitespace-nowrap text-sm">
        {formatDate(row.getValue("created_at"))}
      </span>
    ),
  },
  {
    accessorKey: "entity_type",
    header: "Entity Type",
    cell: ({ row }) => (
      <Badge variant="outline">
        {row.getValue<string>("entity_type")}
      </Badge>
    ),
  },
  {
    accessorKey: "event_type",
    header: "Event Type",
    cell: ({ row }) => (
      <span className="text-sm">{row.getValue<string>("event_type")}</span>
    ),
  },
  {
    accessorKey: "entity_id",
    header: "Entity ID",
    cell: ({ row }) => (
      <span className="font-mono text-sm text-muted-foreground">
        {truncateId(row.getValue("entity_id"))}
      </span>
    ),
  },
  {
    accessorKey: "hash",
    header: "Hash",
    cell: ({ row }) => {
      const hash = row.original.hash;
      const prevHash = row.original.prev_hash;
      return (
        <div className="flex items-center gap-2">
          <AuditHashIndicator hash={hash} prevHash={prevHash} />
          <span className="font-mono text-sm text-muted-foreground">
            {hash.slice(0, 8)}
          </span>
        </div>
      );
    },
  },
];
