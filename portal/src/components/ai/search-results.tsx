"use client";

import Link from "next/link";
import type { SearchResult } from "@/types/ai";
import { ROUTES } from "@/lib/constants";
import {
  Card,
  CardHeader,
  CardTitle,
  CardContent,
} from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";

interface SearchResultsProps {
  results: SearchResult[];
  query: string;
}

export function SearchResults({ results, query }: SearchResultsProps) {
  if (results.length === 0) {
    return (
      <Card>
        <CardContent className="py-6 text-center text-sm text-muted-foreground">
          No results found for &quot;{query}&quot;
        </CardContent>
      </Card>
    );
  }

  return (
    <Card>
      <CardHeader>
        <CardTitle className="text-base">
          Search Results ({results.length})
        </CardTitle>
      </CardHeader>
      <CardContent className="space-y-3">
        {results.map((r) => (
          <Link key={r.policy_id} href={ROUTES.POLICY_DETAIL(r.policy_id)}>
            <div className="rounded-md border p-3 transition-colors hover:bg-accent/50 cursor-pointer">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <span className="text-sm font-medium">{r.policy_name}</span>
                  <Badge variant="outline" className="text-xs">
                    {r.policy_type}
                  </Badge>
                </div>
                <div className="flex items-center gap-2">
                  <div className="h-2 w-16 rounded-full bg-muted overflow-hidden">
                    <div
                      className="h-full rounded-full bg-primary"
                      style={{ width: `${r.score * 100}%` }}
                    />
                  </div>
                  <span className="text-xs text-muted-foreground">
                    {Math.round(r.score * 100)}%
                  </span>
                </div>
              </div>
              {r.snippet && (
                <p className="mt-1 text-xs text-muted-foreground line-clamp-2">
                  {r.snippet}
                </p>
              )}
            </div>
          </Link>
        ))}
      </CardContent>
    </Card>
  );
}
