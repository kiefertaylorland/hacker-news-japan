export interface HNComment {
  id: number;
  author: string | null;
  created_at: string;
  text: string | null;
  children: HNComment[];
}
export interface Discussion {
  id: number;
  type: string;
  title: string;
  url?: string | null;
  author?: string | null;
  points?: number | null;
  created_at?: string;
  children: HNComment[];
}

export function isValidStoryId(id: string): boolean {
  return /^[1-9]\d*$/.test(id);
}

export function validateStoryId(id: string): void {
  if (!isValidStoryId(id)) throw new Error("Invalid story id");
}

export async function getDiscussion(id: string): Promise<Discussion | null> {
  validateStoryId(id);
  const response = await fetch(`https://hn.algolia.com/api/v1/items/${id}`, {
    cache: "no-store",
    signal: AbortSignal.timeout(10_000),
  });
  if (response.status === 404) return null;
  if (!response.ok) throw new Error(`Could not load discussion: ${response.status}`);
  const item = await response.json() as Discussion;
  return item.type === "story" ? item : null;
}
