"use client";

import type { PolicyVersion } from "@/types/api";
import { truncateId, formatDate } from "@/lib/utils";
import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";

interface PolicyVersionInfoProps {
  version: PolicyVersion;
}

export function PolicyVersionInfo({ version }: PolicyVersionInfoProps) {
  return (
    <Card>
      <CardHeader>
        <CardTitle>Version Details</CardTitle>
      </CardHeader>
      <CardContent>
        <dl className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <div>
            <dt className="text-sm font-medium text-muted-foreground">
              Version
            </dt>
            <dd className="mt-1 text-sm">v{version.version}</dd>
          </div>
          <div>
            <dt className="text-sm font-medium text-muted-foreground">
              Revision
            </dt>
            <dd className="mt-1 text-sm">{version.revision}</dd>
          </div>
          <div>
            <dt className="text-sm font-medium text-muted-foreground">Hash</dt>
            <dd className="mt-1 font-mono text-sm">
              {truncateId(version.hash)}
            </dd>
          </div>
          <div>
            <dt className="text-sm font-medium text-muted-foreground">
              Created By
            </dt>
            <dd className="mt-1 text-sm">{version.created_by}</dd>
          </div>
          {version.change_notes && (
            <div className="sm:col-span-2">
              <dt className="text-sm font-medium text-muted-foreground">
                Change Notes
              </dt>
              <dd className="mt-1 text-sm">{version.change_notes}</dd>
            </div>
          )}
          {version.approved_by && (
            <div>
              <dt className="text-sm font-medium text-muted-foreground">
                Approved By
              </dt>
              <dd className="mt-1 text-sm">{version.approved_by}</dd>
            </div>
          )}
          {version.approved_at && (
            <div>
              <dt className="text-sm font-medium text-muted-foreground">
                Approved At
              </dt>
              <dd className="mt-1 text-sm">
                {formatDate(version.approved_at)}
              </dd>
            </div>
          )}
        </dl>
      </CardContent>
    </Card>
  );
}
