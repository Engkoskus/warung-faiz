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
      <span className="leading-none">
        <span className="flex items-baseline gap-1">
          <span
            className={cn(
              "text-[0.95rem] font-extrabold tracking-tight",
              inverted ? "text-white" : "text-ink-950"
            )}
          >
            WARUNG
          </span>
          <span
            className={cn(
              "inline-block -rotate-3 font-brand-script text-2xl font-bold leading-none tracking-tight",
              inverted ? "text-brand-300" : "text-brand-500"
            )}
          >
            FAIZ
          </span>
        </span>
        <span
          className={cn(
            "mt-1 block text-[0.58rem] font-semibold uppercase tracking-[0.18em]",
            inverted ? "text-ink-300" : "text-ink-600"
          )}
        >
          Percetakan & Camilan
        </span>
      </span>
    </Link>
  );
}
