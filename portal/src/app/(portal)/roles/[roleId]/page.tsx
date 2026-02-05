"use client";

import { useParams } from "next/navigation";
import Link from "next/link";
import { ArrowLeft } from "lucide-react";

import { useRole } from "@/lib/hooks/use-roles";
import { ROUTES } from "@/lib/constants";
import { RoleDetailCard } from "@/components/roles/role-detail-card";
import { EditRoleForm } from "@/components/roles/edit-role-form";
import { AssignmentList } from "@/components/assignments/assignment-list";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";

export default function RoleDetailPage() {
  const params = useParams();
  const roleId = params.roleId as string;
  const { data: role, isLoading } = useRole(roleId);

  if (isLoading) {
    return (
      <div className="space-y-6">
        <Skeleton className="h-8 w-48" />
        <Skeleton className="h-48 w-full" />
        <Skeleton className="h-48 w-full" />
        <Skeleton className="h-48 w-full" />
      </div>
    );
  }

  if (!role) {
    return (
      <div className="space-y-4">
        <p className="text-muted-foreground">Role not found.</p>
        <Button variant="outline" asChild>
          <Link href={ROUTES.ROLES}>
            <ArrowLeft className="mr-2 h-4 w-4" />
            Back to Roles
          </Link>
        </Button>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex items-center gap-4">
        <Button variant="ghost" size="icon" asChild>
          <Link href={ROUTES.ROLES}>
            <ArrowLeft className="h-4 w-4" />
          </Link>
        </Button>
        <h1 className="text-3xl font-bold tracking-tight">{role.name}</h1>
      </div>

      <RoleDetailCard role={role} />

      <Card>
        <CardHeader>
          <CardTitle>Edit Role</CardTitle>
        </CardHeader>
        <CardContent>
          <EditRoleForm role={role} />
        </CardContent>
      </Card>

      <AssignmentList roleId={roleId} />
    </div>
  );
}
