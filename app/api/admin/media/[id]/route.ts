import { NextResponse } from "next/server";
import { getUser, log } from "@/lib/auth";
import { run } from "@/lib/db";

export const dynamic = "force-dynamic";

export async function DELETE(_req: Request, { params }: { params: Promise<{ id: string }> }) {
  const u = await getUser();
  if (!u) return NextResponse.json({ error: "unauthorized" }, { status: 401 });
  const id = Number((await params).id);
  await run("DELETE FROM media WHERE id=?", [id]);
  await log(u, "delete", "media", id, "");
  return NextResponse.json({ ok: true });
}
