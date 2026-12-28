import { Suspense } from "react";
import { SignInPrompt } from "@/components/auth/SignInPrompt";
import { PageShell } from "@/components/layout/PageShell";
import { PageHeader } from "@/components/layout/PageHeader";
import { ErrorAlert } from "@/components/layout/ErrorAlert";
import { StoryGrid } from "@/components/stories/StoryGrid";
import { UserMenu } from "@/components/auth/UserMenu";
import { Skeleton } from "@/components/ui/skeleton";
import { SavedStories } from "@/components/saved/SavedStories";
import { getCurrentUser } from "@/lib/auth/user";
import { listBookmarks } from "@/lib/bookmarks/queries";
import { getRecommendedStories } from "@/lib/recommendations/stories";

export const metadata = {
  title: "Saved stories · Hacker News Japan",
};

export default function SavedPage() {
  return (
    <Suspense fallback={<SavedSkeleton />}>
      <SavedContent />
    </Suspense>
  );
}

function SavedSkeleton() {
  return <PageShell activePage="/saved">
    <PageHeader title={<h1 className="text-4xl font-bold tracking-tight">Saved stories</h1>} actions={<Skeleton className="h-11 w-40" />} />
    <StoryGrid stories={null} isLoading />
  </PageShell>;
}

async function SavedContent() {
  const user = await getCurrentUser();

  if (!user) {
    return (
      <SignInPrompt
        title="Sign in to see saved stories"
        description="Save stories and come back to them here."
        next="/saved"
      />
    );
  }

  let stories;
  try {
    stories = await listBookmarks(user.id);
  } catch {
    return <PageShell activePage="/saved">
      <PageHeader title={<h1 className="text-4xl font-bold tracking-tight">Saved stories</h1>} actions={<UserMenu user={user} next="/saved" />} />
      <ErrorAlert>Could not load saved stories. Your bookmarks have not been changed.</ErrorAlert>
      <a href="/saved" className="nav-link underline">Retry saved stories</a>
    </PageShell>;
  }
  const recommendations = await getRecommendedStories(stories).catch(() => null);
  return <SavedStories user={user} stories={stories} recommendations={recommendations} />;
}
