import type { AlgoliaResponse, SortBy } from "@/lib/types";
import { CLIENT_SORTS } from "@/lib/search/algolia";
import { Skeleton } from "@/components/ui/skeleton";

interface ResultsHeaderProps {
  results: AlgoliaResponse | null;
  isLoading: boolean;
  sortBy?: SortBy;
}

export function ResultsHeader({ results, isLoading, sortBy }: ResultsHeaderProps) {
  if (isLoading && results) {
    return <p className="min-h-6 text-sm text-muted-foreground">Updating stories… Previous results remain available.</p>;
  }

  if (isLoading) {
    return <Skeleton className="h-6 w-48" />;
  }

  if (!results) {
    return null;
  }

  const count = results.nbHits;
  // Client sorts rank a bounded window of the most relevant matches, not every hit.
  // Stryker disable next-line ConditionalExpression: CLIENT_SORTS.has(undefined) is always false, so this left operand is equivalent either way.
  const isWindowed = sortBy !== undefined && CLIENT_SORTS.has(sortBy);

  return (
    <p className="min-h-6 text-sm tabular-nums text-muted-foreground">
      {isWindowed && "Top "}{count.toLocaleString()} {count !== 1 ? "stories" : "story"}
    </p>
  );
}
