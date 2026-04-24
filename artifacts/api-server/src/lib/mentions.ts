import { db, usersTable } from "@workspace/db";
import { inArray, sql } from "drizzle-orm";

// Extract unique @username mentions from a markdown/plain body.
export function extractMentions(body: string): string[] {
  const out = new Set<string>();
  const re = /(?:^|[^a-zA-Z0-9_])@([a-zA-Z0-9_]{3,32})/g;
  let m: RegExpExecArray | null;
  while ((m = re.exec(body)) !== null) {
    out.add(m[1].toLowerCase());
  }
  return [...out];
}

export async function resolveMentionUserIds(body: string): Promise<{ id: string; username: string }[]> {
  const names = extractMentions(body);
  if (names.length === 0) return [];
  const rows = await db
    .select({ id: usersTable.id, username: usersTable.username })
    .from(usersTable)
    .where(inArray(sql`lower(${usersTable.username})`, names));
  return rows;
}
