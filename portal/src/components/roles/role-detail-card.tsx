"use client";

import type { Role } from "@/types/api";
import { formatDate } from "@/lib/utils";
import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";

interface RoleDetailCardProps {
  role: Role;
}

export function RoleDetailCard({ role }: RoleDetailCardProps) {
  return (
    <Card>
      <CardHeader>
        <CardTitle>{role.name}</CardTitle>
      </CardHeader>
      <CardContent>
        <dl className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <div>
            <dt className="text-sm font-medium text-muted-foreground">
              Description
            </dt>
            <dd className="mt-1 text-sm">
              {role.description || (
                <span className="text-muted-foreground">No description</span>
              )}
            </dd>
          </div>
          <div>
            <dt className="text-sm font-medium text-muted-foreground">
              Created At
            </dt>
            <dd className="mt-1 text-sm">{formatDate(role.created_at)}</dd>
          </div>
          <div>
            <dt className="text-sm font-medium text-muted-foreground">
              Updated At
            </dt>
            <dd className="mt-1 text-sm">{formatDate(role.updated_at)}</dd>
          </div>
          <div className="sm:col-span-2">
            <dt className="text-sm font-medium text-muted-foreground">
              Metadata
            </dt>
            <dd className="mt-1 text-sm">
              {Object.keys(role.metadata).length > 0 ? (
                <pre className="rounded-md bg-muted p-3 font-mono text-xs">
                  {JSON.stringify(role.metadata, null, 2)}
                </pre>
              ) : (
                <span className="text-muted-foreground">No metadata</span>
              )}
            </dd>
          </div>
        </dl>
      </CardContent>
    </Card>
  );
}
