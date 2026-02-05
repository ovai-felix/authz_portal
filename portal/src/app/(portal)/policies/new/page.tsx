"use client";

import Link from "next/link";
import { ArrowLeft } from "lucide-react";

import { ROUTES } from "@/lib/constants";
import { CreatePolicyForm } from "@/components/policies/create-policy-form";
import { Button } from "@/components/ui/button";

export default function NewPolicyPage() {
  return (
    <div className="space-y-6">
      <div className="flex items-center gap-4">
        <Button variant="ghost" size="icon" asChild>
          <Link href={ROUTES.POLICIES}>
            <ArrowLeft className="h-4 w-4" />
          </Link>
        </Button>
        <div>
          <h1 className="text-3xl font-bold tracking-tight">Create Policy</h1>
          <p className="text-muted-foreground">
            Define a new authorization policy
          </p>
        </div>
      </div>

      <div className="max-w-2xl">
        <CreatePolicyForm />
      </div>
    </div>
  );
}
