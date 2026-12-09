import { NextResponse } from "next/server";
import { getCurrentUser } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { getFavouriteTeamIds } from "@/lib/queries";

export async function GET(req: Request) {
  const user = await getCurrentUser();
  const favIds = new Set(await getFavouriteTeamIds(user?.id));
  const { searchParams } = new URL(req.url);
  const query = (searchParams.get("q") || "").trim();
  const page = Math.max(1, Number(searchParams.get("page") || "1"));
  const limit = 24;

  const where = query
    ? {
        OR: [
          { name: { contains: query, mode: "insensitive" as const } },
          { shortName: { contains: query, mode: "insensitive" as const } },
          { country: { contains: query, mode: "insensitive" as const } },
        ],
      }
    : {};

  const [teams, total] = await Promise.all([
    prisma.team.findMany({
      where,
      orderBy: { name: "asc" },
      skip: (page - 1) * limit,
      take: limit,
    }),
    prisma.team.count({ where }),
  ]);

  return NextResponse.json({
    teams: teams.map((t) => ({ ...t, isFavourite: favIds.has(t.id) })),
    total,
    page,
    totalPages: Math.max(1, Math.ceil(total / limit)),
  });
}
