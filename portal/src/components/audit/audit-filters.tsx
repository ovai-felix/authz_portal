"use client";

import { AuditFilters } from "@/lib/hooks/use-audit";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Button } from "@/components/ui/button";

interface AuditFiltersProps {
  filters: AuditFilters;
  onFilterChange: (filters: AuditFilters) => void;
}

const ENTITY_TYPE_OPTIONS = ["all", "policy", "role", "assignment", "permission"];

export function AuditFiltersBar({ filters, onFilterChange }: AuditFiltersProps) {
  const handleEntityTypeChange = (value: string) => {
    onFilterChange({
      ...filters,
      entity_type: value === "all" ? undefined : value,
    });
  };

  const handleEventTypeChange = (value: string) => {
    onFilterChange({
      ...filters,
      event_type: value || undefined,
    });
  };

  const handleFromChange = (value: string) => {
    onFilterChange({
      ...filters,
      from: value || undefined,
    });
  };

  const handleToChange = (value: string) => {
    onFilterChange({
      ...filters,
      to: value || undefined,
    });
  };

  const handleClear = () => {
    onFilterChange({});
  };

  return (
    <div className="flex flex-wrap items-end gap-4">
      <div className="flex flex-col gap-1.5">
        <Label htmlFor="entity-type-filter">Entity Type</Label>
        <Select
          value={filters.entity_type ?? "all"}
          onValueChange={handleEntityTypeChange}
        >
          <SelectTrigger id="entity-type-filter" className="w-[180px]">
            <SelectValue placeholder="All entity types" />
          </SelectTrigger>
          <SelectContent>
            {ENTITY_TYPE_OPTIONS.map((option) => (
              <SelectItem key={option} value={option}>
                {option.charAt(0).toUpperCase() + option.slice(1)}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      </div>

      <div className="flex flex-col gap-1.5">
        <Label htmlFor="event-type-filter">Event Type</Label>
        <Input
          id="event-type-filter"
          placeholder="Search event type..."
          className="w-[200px]"
          value={filters.event_type ?? ""}
          onChange={(e) => handleEventTypeChange(e.target.value)}
        />
      </div>

      <div className="flex flex-col gap-1.5">
        <Label htmlFor="date-from-filter">Date From</Label>
        <Input
          id="date-from-filter"
          type="date"
          className="w-[160px]"
          value={filters.from ?? ""}
          onChange={(e) => handleFromChange(e.target.value)}
        />
      </div>

      <div className="flex flex-col gap-1.5">
        <Label htmlFor="date-to-filter">Date To</Label>
        <Input
          id="date-to-filter"
          type="date"
          className="w-[160px]"
          value={filters.to ?? ""}
          onChange={(e) => handleToChange(e.target.value)}
        />
      </div>

      <Button variant="outline" onClick={handleClear}>
        Clear
      </Button>
    </div>
  );
}
