"use client";

import { useState } from "react";
import { formatDistanceToNow } from "date-fns";
import { Plus, Trash2 } from "lucide-react";

import { useAssignments } from "@/lib/hooks/use-assignments";
import { truncateId, formatDate } from "@/lib/utils";
import { AssignUserDialog } from "@/components/assignments/assign-user-dialog";
import { RemoveAssignmentDialog } from "@/components/assignments/remove-assignment-dialog";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";

interface AssignmentListProps {
  roleId: string;
}

export function AssignmentList({ roleId }: AssignmentListProps) {
  const { data, isLoading, fetchNextPage, hasNextPage } =
    useAssignments(roleId);
  const [assignOpen, setAssignOpen] = useState(false);
  const [removeTarget, setRemoveTarget] = useState<{
    userId: string;
    open: boolean;
  }>({ userId: "", open: false });

  const assignments = data?.pages.flatMap((page) => page.data) ?? [];

  if (isLoading) {
    return (
      <div className="space-y-3">
        <Skeleton className="h-10 w-full" />
        <Skeleton className="h-10 w-full" />
        <Skeleton className="h-10 w-full" />
      </div>
    );
  }

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <h3 className="text-lg font-semibold">Assignments</h3>
        <Button size="sm" onClick={() => setAssignOpen(true)}>
          <Plus className="mr-2 h-4 w-4" />
          Assign User
        </Button>
      </div>

      <div className="rounded-md border">
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>User ID</TableHead>
              <TableHead>Type</TableHead>
              <TableHead>Granted By</TableHead>
              <TableHead>Created</TableHead>
              <TableHead>Expires</TableHead>
              <TableHead className="w-[80px]">Actions</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {assignments.length > 0 ? (
              assignments.map((assignment) => (
                <TableRow key={assignment.id}>
                  <TableCell className="font-mono text-sm">
                    {truncateId(assignment.user_id)}
                  </TableCell>
                  <TableCell>
                    <Badge
                      variant={
                        assignment.assignment_type === "permanent"
                          ? "default"
                          : "secondary"
                      }
                    >
                      {assignment.assignment_type}
                    </Badge>
                  </TableCell>
                  <TableCell className="font-mono text-sm">
                    {truncateId(assignment.granted_by)}
                  </TableCell>
                  <TableCell>
                    {formatDistanceToNow(new Date(assignment.created_at), {
                      addSuffix: true,
                    })}
                  </TableCell>
                  <TableCell>
                    {assignment.expires_at
                      ? formatDate(assignment.expires_at)
                      : "--"}
                  </TableCell>
                  <TableCell>
                    <Button
                      variant="ghost"
                      size="icon"
                      className="h-8 w-8 text-destructive hover:text-destructive"
                      onClick={() =>
                        setRemoveTarget({
                          userId: assignment.user_id,
                          open: true,
                        })
                      }
                    >
                      <Trash2 className="h-4 w-4" />
                      <span className="sr-only">Remove assignment</span>
                    </Button>
                  </TableCell>
                </TableRow>
              ))
            ) : (
              <TableRow>
                <TableCell colSpan={6} className="h-24 text-center">
                  No assignments found.
                </TableCell>
              </TableRow>
            )}
          </TableBody>
        </Table>
      </div>

      {hasNextPage && (
        <div className="flex justify-center">
          <Button variant="outline" onClick={() => fetchNextPage()}>
            Load more
          </Button>
        </div>
      )}

      <AssignUserDialog
        roleId={roleId}
        open={assignOpen}
        onOpenChange={setAssignOpen}
      />

      <RemoveAssignmentDialog
        userId={removeTarget.userId}
        roleId={roleId}
        open={removeTarget.open}
        onOpenChange={(open) =>
          setRemoveTarget((prev) => ({ ...prev, open }))
        }
      />
    </div>
  );
}
