"use client";

import type { Policy } from "@/types/api";
import { PolicyStatusBadge } from "@/components/policies/policy-status-badge";
import { truncateId, formatDate } from "@/lib/utils";
import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";

interface PolicyDetailCardProps {
  policy: Policy;
}

export function PolicyDetailCard({ policy }: PolicyDetailCardProps) {
  return (
    <Card>
      <CardHeader>
        <CardTitle className="flex items-center justify-between">
          <span>{policy.name}</span>
          <PolicyStatusBadge status={policy.status} />
        </CardTitle>
      </CardHeader>
      <CardContent>
        <dl className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <div>
            <dt className="text-sm font-medium text-muted-foreground">Type</dt>
            <dd className="mt-1 text-sm">
              {policy.type.charAt(0).toUpperCase() + policy.type.slice(1)}
            </dd>
          </div>
          <div>
            <dt className="text-sm font-medium text-muted-foreground">
              Version
            </dt>
            <dd className="mt-1 text-sm">v{policy.current_version}</dd>
          </div>
          <div>
            <dt className="text-sm font-medium text-muted-foreground">
              Created By
            </dt>
            <dd className="mt-1 text-sm">{policy.created_by}</dd>
          </div>
          <div>
            <dt className="text-sm font-medium text-muted-foreground">
              Created At
            </dt>
            <dd className="mt-1 text-sm">{formatDate(policy.created_at)}</dd>
          </div>
          <div>
            <dt className="text-sm font-medium text-muted-foreground">
              Updated At
            </dt>
            <dd className="mt-1 text-sm">{formatDate(policy.updated_at)}</dd>
          </div>
          <div>
            <dt className="text-sm font-medium text-muted-foreground">Hash</dt>
            <dd className="mt-1 font-mono text-sm">
              {truncateId(policy.hash)}
            </dd>
          </div>
        </dl>
      </CardContent>
    </Card>
  );
}
