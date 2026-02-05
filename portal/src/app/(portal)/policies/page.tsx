"use client";

import Link from "next/link";
import { Plus } from "lucide-react";

import { usePolicies } from "@/lib/hooks/use-policies";
import { ROUTES } from "@/lib/constants";
import { policyColumns } from "@/components/policies/policy-columns";
import { PolicyDataTable } from "@/components/policies/policy-data-table";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";

export default function PoliciesPage() {
  const { data, isLoading, fetchNextPage, hasNextPage } = usePolicies();

  const policies = data?.pages.flatMap((page) => page.data) ?? [];

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold tracking-tight">Policies</h1>
          <p className="text-muted-foreground">
            Manage authorization policies
          </p>
        </div>
        <Button asChild>
          <Link href={ROUTES.POLICY_NEW}>
            <Plus className="mr-2 h-4 w-4" />
            New Policy
          </Link>
        </Button>
      </div>

      {isLoading ? (
        <div className="space-y-3">
          <Skeleton className="h-10 w-full" />
          <Skeleton className="h-10 w-full" />
          <Skeleton className="h-10 w-full" />
          <Skeleton className="h-10 w-full" />
          <Skeleton className="h-10 w-full" />
        </div>
      ) : (
        <PolicyDataTable
          columns={policyColumns}
          data={policies}
          onLoadMore={() => fetchNextPage()}
          hasMore={hasNextPage}
        />
      )}
    </div>
  );
}
