"use client";

import Link from "next/link";
import { Users, Shield, ArrowRight } from "lucide-react";
import { ROUTES } from "@/lib/constants";
import {
  Card,
  CardHeader,
  CardTitle,
  CardDescription,
  CardContent,
} from "@/components/ui/card";
import { Button } from "@/components/ui/button";

export default function UsersPage() {
  return (
    <div className="space-y-8">
      <div>
        <h1 className="text-3xl font-bold tracking-tight">Users</h1>
        <p className="text-muted-foreground mt-1">
          Manage user access and role assignments.
        </p>
      </div>

      <Card className="max-w-2xl">
        <CardHeader>
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-muted">
              <Users className="h-5 w-5 text-muted-foreground" />
            </div>
            <div>
              <CardTitle>Role-Based User Management</CardTitle>
              <CardDescription>
                Users are managed through role assignments.
              </CardDescription>
            </div>
          </div>
        </CardHeader>
        <CardContent className="space-y-4">
          <p className="text-sm text-muted-foreground leading-relaxed">
            User management is handled through role assignments. Navigate to a
            specific role to view and manage user assignments. Each role defines
            the permissions and access level granted to its assigned users.
          </p>

          <Link href={ROUTES.ROLES}>
            <Button className="gap-2">
              <Shield className="h-4 w-4" />
              Go to Roles
              <ArrowRight className="h-4 w-4" />
            </Button>
          </Link>
        </CardContent>
      </Card>
    </div>
  );
}
