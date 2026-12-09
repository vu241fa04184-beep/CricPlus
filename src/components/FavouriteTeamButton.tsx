"use client";

import { useState } from "react";
import { Heart, Loader2 } from "lucide-react";
import { useRouter } from "next/navigation";

export function FavouriteTeamButton({
  teamId,
  initialFollowing,
  isAuthenticated,
  compact = false,
}: {
  teamId: string;
  initialFollowing: boolean;
  isAuthenticated: boolean;
  compact?: boolean;
}) {
  const [following, setFollowing] = useState(initialFollowing);
  const [loading, setLoading] = useState(false);
  const router = useRouter();

  async function toggleFollow(e: React.MouseEvent) {
    e.preventDefault();
    e.stopPropagation();

    if (!isAuthenticated) {
      router.push("/login");
      return;
    }

    setLoading(true);
    try {
      const res = await fetch(
        following ? `/api/favourites?teamId=${encodeURIComponent(teamId)}` : "/api/favourites",
        {
          method: following ? "DELETE" : "POST",
          headers: { "Content-Type": "application/json" },
          body: following ? undefined : JSON.stringify({ teamId }),
        }
      );

      if (res.ok) {
        setFollowing(!following);
        router.refresh();
      }
    } finally {
      setLoading(false);
    }
  }

  return (
    <button
      type="button"
      onClick={toggleFollow}
      disabled={loading}
      aria-label={following ? "Unfollow team" : "Follow team"}
      className={`inline-flex items-center gap-1.5 rounded-xl border font-semibold transition cursor-pointer ${
        compact ? "px-2.5 py-1.5 text-xs" : "px-3.5 py-2 text-xs sm:text-sm"
      } ${
        following
          ? "border-emerald-500/40 bg-emerald-500/15 text-emerald-300 hover:bg-emerald-500/25"
          : "border-sky-500/30 bg-sky-500/10 text-sky-300 hover:bg-sky-500/20"
      }`}
    >
      {loading ? (
        <Loader2 className="h-3.5 w-3.5 animate-spin" />
      ) : (
        <Heart className={`h-3.5 w-3.5 ${following ? "fill-emerald-400 text-emerald-400" : ""}`} />
      )}
      <span>{following ? "Following" : "Follow Team"}</span>
    </button>
  );
}
