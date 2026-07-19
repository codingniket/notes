// Parses safe, bounded list pagination values.
import { env } from "@/lib/config/env";

/** Returns validated page, limit, and skip values for a URL. */
export function getPagination(url: URL) {
  const requestedPage = Number(url.searchParams.get("page"));
  const requestedLimit = Number(url.searchParams.get("limit"));
  const page = Number.isInteger(requestedPage) && requestedPage > 0 ? requestedPage : 1;
  const limit = Number.isInteger(requestedLimit) && requestedLimit > 0
    ? Math.min(requestedLimit, env.MAX_PAGE_SIZE)
    : env.DEFAULT_PAGE_SIZE;
  return { page, limit, skip: (page - 1) * limit };
}
