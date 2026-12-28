import Link from "next/link";
import { Suspense } from "react";
import { SignInPrompt } from "@/components/auth/SignInPrompt";
import { UserMenu } from "@/components/auth/UserMenu";
import { ErrorAlert } from "@/components/layout/ErrorAlert";
import { PageShell } from "@/components/layout/PageShell";
import { PageHeader } from "@/components/layout/PageHeader";
import { Skeleton } from "@/components/ui/skeleton";
import { ProfileCommentList, ProfileStoryList } from "@/components/profile/ProfileLists";
import { getCurrentUser } from "@/lib/auth/user";
import { listBookmarks } from "@/lib/bookmarks/queries";
import { getAccountCreatedAt, listFavoriteComments, listUpvotedComments, listUpvotedStories } from "@/lib/profile/queries";

export const metadata = {
  title: "Profile · Hacker News Japan",
};

// The view keys are public URLs, so they keep their original names.
const VIEWS = {
  "upvoted-submissions": { title: "Upvoted stories", load: async (userId: string) => <ProfileStoryList stories={await listUpvotedStories(userId)} /> },
  "upvoted-comments": { title: "Upvoted comments", load: async (userId: string) => <ProfileCommentList comments={await listUpvotedComments(userId)} /> },
  "favorite-submissions": { title: "Saved stories", load: async (userId: string) => <ProfileStoryList stories={await listBookmarks(userId)} /> },
  "favorite-comments": { title: "Favorite comments", load: async (userId: string) => <ProfileCommentList comments={await listFavoriteComments(userId)} /> },
};
type View = keyof typeof VIEWS;

interface Props { searchParams: Promise<{ view?: string | string[] }> }

export default function ProfilePage({ searchParams }: Props) {
  return (
    <Suspense fallback={<PageShell activePage="/profile"><div role="status" className="space-y-5"><span className="sr-only">Loading profile…</span><Skeleton className="h-24 w-full" /><Skeleton className="h-40 w-full" /></div></PageShell>}>
      <ProfileContent searchParams={searchParams} />
    </Suspense>
  );
}

async function ProfileContent({ searchParams }: Props) {
  const [user, { view: requested }] = await Promise.all([getCurrentUser(), searchParams]);
  if (!user) {
    return <SignInPrompt title="Sign in to see your profile" description="Find the stories and comments you upvoted or saved." next="/profile" />;
  }
  const view = Object.keys(VIEWS).find((key): key is View => key === requested) ?? null;
  let createdAt, list;
  try {
    [createdAt, list] = await Promise.all([getAccountCreatedAt(), view && VIEWS[view].load(user.id)]);
  } catch {
    const href = view ? `/profile?view=${view}` : "/profile";
    return <PageShell activePage="/profile"><h1 className="text-3xl font-semibold">Profile unavailable</h1><ErrorAlert>Could not load your profile. Please try again.</ErrorAlert><a href={href} className="inline-flex min-h-11 items-center text-hn hover:underline">Retry</a></PageShell>;
  }
  return (
    <PageShell activePage="/profile">
      <PageHeader
        title={<h1 className="text-3xl font-semibold tracking-tight">Profile</h1>}
        description={<span>Joined <time dateTime={createdAt}>{new Date(createdAt).toLocaleDateString("en-US", { dateStyle: "long", timeZone: "UTC" })}</time></span>}
        actions={<UserMenu user={user} next="/profile" />}
      />
      <div className="space-y-2">
        <nav aria-label="Your lists" className="flex flex-wrap gap-2">
          {Object.entries(VIEWS).map(([key, { title }]) => (
            <Link key={key} href={`/profile?view=${key}`} aria-current={view === key ? "page" : undefined} className="nav-link">{title}</Link>
          ))}
        </nav>
        <p className="text-sm text-muted-foreground">Only you can see these lists.</p>
      </div>
      {view && (
        <section aria-label="Reading activity" className="space-y-4">
          <h2 className="sr-only">{VIEWS[view].title}</h2>
          {list}
        </section>
      )}
    </PageShell>
  );
}
