"use client";

import { useEffect, useRef, useState } from "react";
import gsap from "gsap";

const INTRO_KEY = "wf_intro_seen";

declare global {
  interface Window {
    __wfIntroActive?: boolean;
  }
}

export function AppLaunchIntro() {
  const overlayRef = useRef<HTMLDivElement>(null);
  const [hidden, setHidden] = useState(false);

  useEffect(() => {
    const el = overlayRef.current;
    if (!el) return;

    let shouldSkip = false;
    try {
      shouldSkip =
        document.documentElement.classList.contains("wf-intro-skip") ||
        window.sessionStorage.getItem(INTRO_KEY) === "1" ||
        window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    } catch {
      shouldSkip = false;
    }

    if (shouldSkip) {
      window.__wfIntroActive = false;
      setHidden(true);
      window.dispatchEvent(new CustomEvent("wf:intro-done"));
      return;
    }

    window.__wfIntroActive = true;
    try {
      window.sessionStorage.setItem(INTRO_KEY, "1");
    } catch {
      // Abaikan jika storage diblokir
    }

    let finished = false;
    const finish = () => {
      if (finished) return;
      finished = true;
      window.__wfIntroActive = false;
      document.documentElement.classList.add("wf-intro-skip");
      setHidden(true);
      window.dispatchEvent(new CustomEvent("wf:intro-done"));
    };

    const ctx = gsap.context(() => {
      const drawPaths = el.querySelectorAll<SVGGeometryElement>("[data-intro-line]");
      drawPaths.forEach((path) => {
        const len = typeof path.getTotalLength === "function" ? path.getTotalLength() : 160;
        gsap.set(path, {
          strokeDasharray: len,
          strokeDashoffset: len,
        });
      });

      const tl = gsap.timeline({
        defaults: { ease: "power3.out" },
      });

      tl.to("[data-intro-line]", {
        strokeDashoffset: 0,
        duration: 0.36,
        stagger: 0.03,
        ease: "power2.inOut",
      })
        .fromTo(
          "[data-intro-mark-fill]",
          { opacity: 0, scale: 0.88, transformOrigin: "center" },
          { opacity: 1, scale: 1, duration: 0.22 },
          "-=0.2"
        )
        .fromTo(
          "[data-intro-text]",
          { opacity: 0, y: 10 },
          { opacity: 1, y: 0, duration: 0.24, stagger: 0.04 },
          "-=0.16"
        )
        .fromTo(
          "[data-intro-bar]",
          { scaleX: 0, transformOrigin: "left center" },
          { scaleX: 1, duration: 0.26, ease: "power2.inOut" },
          "-=0.18"
        )
        .add(() => {
          window.__wfIntroActive = false;
          window.dispatchEvent(new CustomEvent("wf:intro-done"));
        })
        .to(el, {
          yPercent: -100,
          opacity: 0,
          duration: 0.34,
          ease: "power3.inOut",
          onComplete: finish,
        });
    }, overlayRef);

    const failsafe = window.setTimeout(finish, 1400);

    return () => {
      window.clearTimeout(failsafe);
      ctx.revert();
    };
  }, []);

  if (hidden) return null;

  return (
    <div
      ref={overlayRef}
      aria-hidden="true"
      onClick={() => {
        window.__wfIntroActive = false;
        document.documentElement.classList.add("wf-intro-skip");
        setHidden(true);
        window.dispatchEvent(new CustomEvent("wf:intro-done"));
      }}
      className="wf-intro-overlay fixed inset-0 z-[100] flex flex-col items-center justify-center overflow-hidden bg-cream px-6 text-center"
    >
      {/* Latar garis dekoratif */}
      <svg
        className="pointer-events-none absolute inset-0 h-full w-full opacity-45"
        viewBox="0 0 400 800"
        preserveAspectRatio="none"
      >
        <path
          data-intro-line
          d="M-20 140 C 120 90, 260 210, 420 130"
          fill="none"
          stroke="#fdba74"
          strokeWidth="1.5"
        />
        <path
          data-intro-line
          d="M-20 660 C 140 720, 270 590, 420 670"
          fill="none"
          stroke="#fed7aa"
          strokeWidth="1.5"
        />
      </svg>

      <div className="relative flex flex-col items-center">
        {/* Emblem WARUNG FAIZ dengan animasi garis SVG */}
        <svg
          width="84"
          height="84"
          viewBox="0 0 64 64"
          className="drop-shadow-sm"
        >
          <defs>
            <linearGradient id="wf-intro-grad" x1="0" y1="0" x2="1" y2="1">
              <stop offset="0" stopColor="#fb923c" />
              <stop offset="1" stopColor="#ea580c" />
            </linearGradient>
          </defs>
          <rect
            data-intro-mark-fill
            width="64"
            height="64"
            rx="18"
            fill="url(#wf-intro-grad)"
          />
          <rect
            data-intro-line
            x="2"
            y="2"
            width="60"
            height="60"
            rx="16"
            fill="none"
            stroke="#c2410c"
            strokeWidth="2"
          />
          <path
            data-intro-line
            d="M14 25h36l-3-9H17z"
            fill="#fff7ed"
            stroke="#fff7ed"
            strokeWidth="1.5"
            strokeLinejoin="round"
          />
          <path
            data-intro-mark-fill
            d="M16 25h32v6c0 9-7 16-16 16S16 40 16 31z"
            fill="#0f2438"
          />
          <path
            data-intro-line
            d="M24 34c4-7 12-7 16 0"
            fill="none"
            stroke="#f97316"
            strokeWidth="4"
            strokeLinecap="round"
          />
          <circle
            data-intro-mark-fill
            cx="46"
            cy="18"
            r="3.5"
            fill="#fde68a"
          />
        </svg>

        <p
          data-intro-text
          className="mt-5 text-xl font-extrabold tracking-tight text-ink-950"
        >
          WARUNG <span className="text-brand-600">FAIZ</span>
        </p>
        <p
          data-intro-text
          className="mt-1 text-xs font-semibold tracking-wide text-ink-500"
        >
          Pesan Mudah, Belanja Praktis.
        </p>

        <div className="mt-5 h-1 w-32 overflow-hidden rounded-full bg-brand-100">
          <div
            data-intro-bar
            className="h-full w-full rounded-full bg-gradient-to-r from-brand-400 to-brand-600"
          />
        </div>
      </div>
    </div>
  );
}
