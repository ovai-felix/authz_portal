"use client";

import { useState } from "react";
import Link from "next/link";
import { ROUTES } from "@/lib/constants";
import { useAISearch } from "@/lib/hooks/use-ai-search";

import {
  Card,
  CardHeader,
  CardTitle,
  CardDescription,
  CardContent,
} from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { MessageSquare, Wand2, BarChart3, Search, ArrowRight } from "lucide-react";
import { SearchResults } from "@/components/ai/search-results";

const capabilities = [
  {
    title: "Generate Policy",
    description: "Describe what you need in plain language and get a YAML policy definition.",
    href: ROUTES.AI_GENERATE,
    icon: Wand2,
  },
  {
    title: "Chat Assistant",
    description: "Have a conversation to build, review, or understand authorization policies.",
    href: ROUTES.AI_CHAT,
    icon: MessageSquare,
  },
  {
    title: "Optimize Policies",
    description: "Analyze existing policies for redundancies, conflicts, and improvement opportunities.",
    href: ROUTES.AI_HOME,
    icon: BarChart3,
  },
];

export default function AIHubPage() {
  const [searchQuery, setSearchQuery] = useState("");
  const searchMutation = useAISearch();

  const handleSearch = (e: React.FormEvent) => {
    e.preventDefault();
    if (searchQuery.trim().length >= 2) {
      searchMutation.mutate({ query: searchQuery.trim() });
    }
  };

  return (
    <div className="space-y-8">
      <div>
        <h1 className="text-3xl font-bold tracking-tight">AI Assistant</h1>
        <p className="text-muted-foreground mt-1">
          Use AI to generate, optimize, and search authorization policies.
        </p>
      </div>

      {/* Search Bar */}
      <Card>
        <CardContent className="pt-6">
          <form onSubmit={handleSearch} className="flex gap-3">
            <div className="relative flex-1">
              <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
              <Input
                placeholder="Search policies by natural language..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="pl-10"
              />
            </div>
            <Button type="submit" disabled={searchMutation.isPending}>
              {searchMutation.isPending ? "Searching..." : "Search"}
            </Button>
          </form>
        </CardContent>
      </Card>

      {/* Search Results */}
      {searchMutation.data && (
        <SearchResults
          results={searchMutation.data.results}
          query={searchMutation.data.query}
        />
      )}

      {/* Capability Cards */}
      <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
        {capabilities.map((cap) => {
          const Icon = cap.icon;
          return (
            <Link key={cap.href} href={cap.href}>
              <Card className="h-full transition-colors hover:bg-accent/50 cursor-pointer">
                <CardHeader>
                  <div className="flex items-center gap-3">
                    <div className="rounded-lg bg-primary/10 p-2">
                      <Icon className="h-5 w-5 text-primary" />
                    </div>
                    <CardTitle className="text-lg">{cap.title}</CardTitle>
                  </div>
                  <CardDescription className="mt-2">
                    {cap.description}
                  </CardDescription>
                </CardHeader>
                <CardContent>
                  <div className="flex items-center text-sm text-primary font-medium">
                    Get started
                    <ArrowRight className="ml-1 h-4 w-4" />
                  </div>
                </CardContent>
              </Card>
            </Link>
          );
        })}
      </div>
    </div>
  );
}
