"use client";

import {
  Table, TableBody, TableCell, TableHead, TableHeader, TableRow,
} from "@/components/ui/table";
import { Badge } from "@/components/ui/badge";

interface CatalogEntry {
  id: string;
  policy_urn: string;
  name: string;
  domain: string;
  source_engine: string;
  compliance_tags: string[];
  created_at: string;
}

interface CatalogTableProps {
  data: CatalogEntry[];
}

export function CatalogTable({ data }: CatalogTableProps) {
  return (
    <div className="rounded-md border">
      <Table>
        <TableHeader>
          <TableRow>
            <TableHead>Name</TableHead>
            <TableHead>URN</TableHead>
            <TableHead>Domain</TableHead>
            <TableHead>Engine</TableHead>
            <TableHead>Tags</TableHead>
            <TableHead>Registered</TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          {data.length === 0 ? (
            <TableRow>
              <TableCell colSpan={6} className="text-center text-muted-foreground py-8">
                No catalog entries found
              </TableCell>
            </TableRow>
          ) : (
            data.map((entry) => (
              <TableRow key={entry.id}>
                <TableCell className="font-medium">{entry.name}</TableCell>
                <TableCell className="font-mono text-xs max-w-[200px] truncate">
                  {entry.policy_urn}
                </TableCell>
                <TableCell>
                  <Badge variant="secondary">{entry.domain}</Badge>
                </TableCell>
                <TableCell className="text-xs">{entry.source_engine}</TableCell>
                <TableCell>
                  <div className="flex flex-wrap gap-1">
                    {entry.compliance_tags.map((tag) => (
                      <Badge key={tag} variant="outline" className="text-xs">{tag}</Badge>
                    ))}
                  </div>
                </TableCell>
                <TableCell className="text-muted-foreground text-xs">
                  {new Date(entry.created_at).toLocaleDateString()}
                </TableCell>
              </TableRow>
            ))
          )}
        </TableBody>
      </Table>
    </div>
  );
}
