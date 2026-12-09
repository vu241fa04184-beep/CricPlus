"use client";

import { useState } from "react";

export function TeamLogo({
  name,
  shortName,
  logo,
  size = "md",
}: {
  name: string;
  shortName?: string | null;
  logo?: string | null;
  size?: "sm" | "md" | "lg";
}) {
  const [imgFailed, setImgFailed] = useState(false);

  const dims =
    size === "sm"
      ? "h-8 w-8 text-[11px]"
      : size === "lg"
      ? "h-14 w-14 text-base"
      : "h-10 w-10 text-xs";

  const code = (shortName || name.slice(0, 3)).toUpperCase().slice(0, 3);

  if (logo && !imgFailed) {
    return (
      <div
        className={`${dims} relative shrink-0 overflow-hidden rounded-xl border border-sky-400/20 bg-slate-900/90 p-1 flex items-center justify-center`}
      >
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          src={logo}
          alt={`${name} logo`}
          className="h-full w-full object-contain"
          onError={() => setImgFailed(true)}
        />
      </div>
    );
  }

  return (
    <div
      className={`${dims} shrink-0 rounded-xl border border-sky-400/25 bg-gradient-to-br from-sky-500/20 to-emerald-500/20 font-bold tracking-wider text-sky-300 flex items-center justify-center`}
    >
      {code}
    </div>
  );
}
