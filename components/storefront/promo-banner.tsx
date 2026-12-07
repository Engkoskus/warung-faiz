"use client";

import { useEffect, useState } from "react";
import { ArrowLeft, ArrowRight, ArrowUpRight, Tag } from "lucide-react";
import { isValidHttpUrl } from "@/lib/utils";

export function PromoBanner({
  messages,
  link,
}: {
  messages: string[];
  link: string | null;
}) {
  const [activeIndex, setActiveIndex] = useState(0);
  const [paused, setPaused] = useState(false);
  const safeLink =
    link &&
    ((link.startsWith("/") && !link.startsWith("//")) || isValidHttpUrl(link))
      ? link
      : null;
  const externalLink = Boolean(safeLink && isValidHttpUrl(safeLink));

  useEffect(() => {
    if (paused || messages.length < 2) return;
    const ua = navigator.userAgent.toLowerCase();
    const lowPower =
      document.documentElement.classList.contains("wf-low-power") ||
      /armv7l|i686|i386|x86_32|32-bit/.test(ua) ||
      window.matchMedia("(max-width: 767px)").matches;
    if (lowPower) return;

    const timer = window.setInterval(() => {
      setActiveIndex((index) => (index + 1) % messages.length);
    }, 5000);
    return () => window.clearInterval(timer);
  }, [messages.length, paused]);

  if (messages.length === 0) return null;

  const showPrevious = () => {
    setActiveIndex((index) => (index - 1 + messages.length) % messages.length);
  };
  const showNext = () => {
    setActiveIndex((index) => (index + 1) % messages.length);
  };

  return (
    <section
      className="container-page py-4 sm:py-5"
      aria-label="Promo toko"
      onMouseEnter={() => setPaused(true)}
      onMouseLeave={() => setPaused(false)}
      onFocus={() => setPaused(true)}
      onBlur={(event) => {
        if (!event.currentTarget.contains(event.relatedTarget)) {
          setPaused(false);
        }
      }}
    >
      <div className="relative flex min-h-24 items-center gap-3 overflow-hidden rounded-2xl bg-gradient-to-r from-brand-700 via-brand-600 to-amber-500 p-4 text-white shadow-soft sm:min-h-28 sm:gap-4 sm:px-6">
        <span
          aria-hidden="true"
          className="pointer-events-none absolute -right-7 -top-12 h-36 w-36 rounded-full border-[18px] border-white/10"
        />
        <span className="relative flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-white/15 sm:h-12 sm:w-12">
          <Tag className="h-5 w-5 sm:h-6 sm:w-6" />
        </span>

        <div className="relative min-w-0 flex-1">
          <p className="text-[0.62rem] font-extrabold uppercase tracking-[0.18em] text-white/75">
            Promo spesial
          </p>
          <div className="mt-1 flex min-h-10 items-center overflow-hidden sm:min-h-11">
            <p
              key={activeIndex}
              className="promo-banner-slide text-sm font-extrabold leading-snug sm:text-base"
              aria-live="off"
            >
              {messages[activeIndex]}
            </p>
          </div>
        </div>

        {messages.length > 1 && (
          <div className="relative flex shrink-0 items-center gap-1">
            <button
              type="button"
              onClick={showPrevious}
              className="flex h-8 w-8 items-center justify-center rounded-full bg-white/15 transition hover:bg-white/25"
              aria-label="Promo sebelumnya"
            >
              <ArrowLeft className="h-4 w-4" />
            </button>
            <span className="min-w-9 text-center text-[0.68rem] font-bold tabular-nums text-white/85">
              {activeIndex + 1}/{messages.length}
            </span>
            <button
              type="button"
              onClick={showNext}
              className="flex h-8 w-8 items-center justify-center rounded-full bg-white/15 transition hover:bg-white/25"
              aria-label="Promo berikutnya"
            >
              <ArrowRight className="h-4 w-4" />
            </button>
          </div>
        )}

        {safeLink && (
          <a
            href={safeLink}
            target={externalLink ? "_blank" : undefined}
            rel={externalLink ? "noopener noreferrer" : undefined}
            className="relative hidden min-h-10 shrink-0 items-center gap-1.5 rounded-xl bg-white px-3 py-2 text-xs font-extrabold text-brand-800 transition hover:bg-brand-50 sm:inline-flex"
          >
            Lihat promo <ArrowUpRight className="h-4 w-4" />
          </a>
        )}
      </div>
      {safeLink && (
        <a
          href={safeLink}
          target={externalLink ? "_blank" : undefined}
          rel={externalLink ? "noopener noreferrer" : undefined}
          className="mt-2 inline-flex min-h-10 items-center gap-1 text-xs font-extrabold text-brand-700 sm:hidden"
        >
          Lihat promo <ArrowUpRight className="h-3.5 w-3.5" />
        </a>
      )}
    </section>
  );
}
