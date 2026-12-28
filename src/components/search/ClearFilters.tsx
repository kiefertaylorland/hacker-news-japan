"use client";

import { DEFAULT_SEARCH_PARAMS } from "@/lib/constants";
import type { SearchParams } from "@/lib/types";
import { Button } from "@/components/ui/button";

interface Props extends SearchParams {
  reset: () => void;
}

/** The controls already show what is selected, so this only offers a way back to the defaults. */
export function ClearFilters({ query, storyType, dateRange, sortBy, reset }: Props) {
  const changed = query !== DEFAULT_SEARCH_PARAMS.query
    || storyType !== DEFAULT_SEARCH_PARAMS.storyType
    || dateRange !== DEFAULT_SEARCH_PARAMS.dateRange
    || sortBy !== DEFAULT_SEARCH_PARAMS.sortBy;
  // The group stays mounted: it takes keyboard focus when the button inside it goes away.
  return (
    <div id="search-filters" role="group" tabIndex={-1} aria-label="Clear filters">
      {changed && <Button variant="ghost" size="sm" className="min-h-11" onClick={() => {
        document.getElementById("search-filters")?.focus();
        reset();
      }}>Clear filters</Button>}
    </div>
  );
}
