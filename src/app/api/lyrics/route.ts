import { prisma } from "@/lib/prisma";

/** GET /api/lyrics?ids=a,b,c → { [songId]: text } */
export async function GET(request: Request) {
  const ids = (new URL(request.url).searchParams.get("ids") ?? "")
    .split(",")
    .map((x) => x.trim())
    .filter(Boolean)
    .slice(0, 100);
  if (!ids.length) return Response.json({});
  const rows = await prisma.lyrics.findMany({ where: { songId: { in: ids } }, select: { songId: true, text: true } });
  return Response.json(Object.fromEntries(rows.map((r) => [r.songId, r.text])), {
    headers: { "Cache-Control": "no-store" },
  });
}
