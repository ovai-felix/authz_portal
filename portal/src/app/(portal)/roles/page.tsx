"use client";

import Link from "next/link";
import { Plus } from "lucide-react";

import { useRoles } from "@/lib/hooks/use-roles";
import { ROUTES } from "@/lib/constants";
import { roleColumns } from "@/components/roles/role-columns";
import { RoleDataTable } from "@/components/roles/role-data-table";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";

export default function RolesPage() {
  const { data, isLoading, fetchNextPage, hasNextPage } = useRoles();

  const roles = data?.pages.flatMap((page) => page.data) ?? [];

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold tracking-tight">Roles</h1>
          <p className="text-muted-foreground">
            Manage roles and assignments
          </p>
        </div>
        <Button asChild>
          <Link href={ROUTES.ROLE_NEW}>
            <Plus className="mr-2 h-4 w-4" />
            New Role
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
        <RoleDataTable
          columns={roleColumns}
          data={roles}
          onLoadMore={() => fetchNextPage()}
          hasMore={hasNextPage}
        />
      )}
    </div>
  );
}
