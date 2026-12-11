import { courses } from "@/content";
import { buildOutline } from "@/shell/outline";

// A static file in the export (ADR-0001: no server functions): the course map the Browse dialog fetches.
export const dynamic = "force-static";

export function GET() {
  return Response.json(buildOutline(courses));
}
