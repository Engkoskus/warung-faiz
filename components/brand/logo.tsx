import Link from "next/link";
import { cn } from "@/lib/utils";

export function Logo({
  className,
  inverted = false,
  animated = false,
}: {
  className?: string;
  inverted?: boolean;
  animated?: boolean;
}) {
  return (
    <Link
      href="/"
      className={cn("group inline-flex items-center gap-2.5", className)}
      aria-label="WARUNG FAIZ — Percetakan & Camilan — Beranda"
    >
      <span className="relative flex h-10 w-10 shrink-0 items-center justify-center overflow-hidden rounded-xl bg-brand-500 shadow-sm ring-1 ring-brand-600/20 transition-transform group-hover:-rotate-3">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          src="/icons/icon-192.png"
          alt=""
          width={40}
          height={40}
          className={cn("h-full w-full", animated && "logo-wiggle")}
        />
      </span>
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img
        src={
          inverted
            ? "/images/wordmark-warung-faiz-inverted.png"
            : "/images/wordmark-warung-faiz.png"
        }
        alt=""
        width={570}
        height={132}
        className="h-auto w-40 shrink-0"
      />
    </Link>
  );
}
