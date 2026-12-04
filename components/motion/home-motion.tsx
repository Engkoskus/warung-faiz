"use client";

import { useEffect, useRef } from "react";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { motion } from "motion/react";

gsap.registerPlugin(ScrollTrigger);
ScrollTrigger.config({ ignoreMobileResize: true });

function prepareDrawLines(container: Element, selector: string) {
  const paths = container.querySelectorAll<SVGGeometryElement>(selector);
  paths.forEach((path) => {
    const len = typeof path.getTotalLength === "function" ? path.getTotalLength() : 220;
    gsap.set(path, {
      strokeDasharray: len,
      strokeDashoffset: len,
    });
  });
  return paths;
}

export function HeroAccentWord({ children }: { children: React.ReactNode }) {
  return (
    <span className="relative inline-block text-brand-600">
      <span className="relative z-10">{children}</span>
      <svg
        aria-hidden="true"
        viewBox="0 0 220 18"
        fill="none"
        preserveAspectRatio="none"
        className="pointer-events-none absolute -bottom-1 left-0 h-3 w-full overflow-visible sm:-bottom-1.5 sm:h-3.5"
      >
        <path
          data-hero-line
          d="M3 13 C 58 4, 152 3, 217 11"
          stroke="#fb923c"
          strokeWidth="4.5"
          strokeLinecap="round"
        />
        <path
          data-hero-line
          d="M28 16 C 95 10, 165 11, 206 15"
          stroke="#fed7aa"
          strokeWidth="2.5"
          strokeLinecap="round"
        />
      </svg>
    </span>
  );
}

export function HeroAnimated({ children }: { children: React.ReactNode }) {
  const rootRef = useRef<HTMLElement>(null);

  useEffect(() => {
    const el = rootRef.current;
    if (!el) return;

    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
      return;
    }

    let played = false;
    let ctx: gsap.Context | undefined;

    const run = () => {
      if (played) return;
      played = true;

      ctx = gsap.context(() => {
        const mm = gsap.matchMedia();

        mm.add(
          {
            isMobile: "(max-width: 767px)",
            isDesktop: "(min-width: 768px)",
          },
          (context) => {
            const { isMobile } = context.conditions as {
              isMobile: boolean;
              isDesktop: boolean;
            };

            prepareDrawLines(el, "[data-hero-line]");

            const tl = gsap.timeline({
              defaults: { ease: "power3.out" },
            });

            tl.fromTo(
              "[data-hero-item]",
              { y: isMobile ? 16 : 22, opacity: 0 },
              {
                y: 0,
                opacity: 1,
                duration: isMobile ? 0.48 : 0.6,
                stagger: isMobile ? 0.06 : 0.08,
                clearProps: "transform",
              }
            )
              .to(
                "[data-hero-line]",
                {
                  strokeDashoffset: 0,
                  duration: isMobile ? 0.75 : 0.95,
                  stagger: 0.1,
                  ease: "power2.inOut",
                },
                "-=0.35"
              )
              .fromTo(
                "[data-hero-card]",
                { y: isMobile ? 18 : 26, scale: 0.96, opacity: 0 },
                {
                  y: 0,
                  scale: 1,
                  opacity: 1,
                  duration: isMobile ? 0.52 : 0.65,
                  clearProps: "transform",
                },
                "-=0.55"
              )
              .fromTo(
                "[data-hero-badge]",
                { y: 14, opacity: 0, scale: 0.94 },
                {
                  y: 0,
                  opacity: 1,
                  scale: 1,
                  duration: 0.45,
                  clearProps: "transform",
                },
                "-=0.3"
              );

            gsap.to("[data-hero-badge]", {
              y: -4,
              duration: 2.2,
              repeat: -1,
              yoyo: true,
              ease: "sine.inOut",
              delay: 1.1,
            });
          }
        );
      }, rootRef);
    };

    const waitingForIntro =
      !document.documentElement.classList.contains("wf-intro-skip") &&
      document.querySelector(".wf-intro-overlay") !== null;

    if (!waitingForIntro) {
      run();
      return () => ctx?.revert();
    }

    // Siapkan posisi awal sebelum tirai intro terbuka
    const preCtx = gsap.context(() => {
      gsap.set("[data-hero-item], [data-hero-card], [data-hero-badge]", {
        opacity: 0,
      });
    }, rootRef);

    const onIntroDone = () => run();
    window.addEventListener("wf:intro-done", onIntroDone, { once: true });
    const failsafe = window.setTimeout(run, 1600);

    return () => {
      window.removeEventListener("wf:intro-done", onIntroDone);
      window.clearTimeout(failsafe);
      preCtx.revert();
      ctx?.revert();
    };
  }, []);

  return (
    <section
      ref={rootRef}
      className="relative overflow-hidden border-b border-ink-100 bg-gradient-to-b from-brand-50 via-cream to-cream"
    >
      <div className="noise-bg absolute inset-0 opacity-60" aria-hidden="true" />
      {/* Garis vektor dekoratif yang tergambar saat load */}
      <svg
        aria-hidden="true"
        viewBox="0 0 1200 620"
        fill="none"
        preserveAspectRatio="none"
        className="pointer-events-none absolute inset-0 h-full w-full opacity-55"
      >
        <path
          data-hero-line
          d="M-40 120 C 180 40, 380 210, 620 110 C 860 15, 1020 165, 1240 85"
          stroke="#fdba74"
          strokeWidth="1.5"
        />
        <path
          data-hero-line
          d="M-40 490 C 210 560, 440 410, 720 500 C 940 570, 1090 440, 1240 490"
          stroke="#fed7aa"
          strokeWidth="1.5"
        />
      </svg>
      {children}
    </section>
  );
}

export function StepsAnimated({ children }: { children: React.ReactNode }) {
  const sectionRef = useRef<HTMLElement>(null);

  useEffect(() => {
    const el = sectionRef.current;
    if (!el) return;

    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
      return;
    }

    const ctx = gsap.context(() => {
      prepareDrawLines(el, "[data-step-line]");

      const tl = gsap.timeline({
        scrollTrigger: {
          trigger: el,
          start: "top 86%",
          once: true,
        },
      });

      tl.fromTo(
        "[data-step-card]",
        { y: 18, opacity: 0 },
        {
          y: 0,
          opacity: 1,
          duration: 0.45,
          stagger: 0.1,
          ease: "power3.out",
          clearProps: "transform",
        }
      ).to(
        "[data-step-line]",
        {
          strokeDashoffset: 0,
          duration: 0.8,
          stagger: 0.12,
          ease: "power2.inOut",
        },
        "-=0.35"
      );
    }, sectionRef);

    return () => ctx.revert();
  }, []);

  return (
    <section ref={sectionRef} className="border-y border-ink-100 bg-white">
      <div className="container-page relative py-10 sm:py-12">
        {/* Garis penghubung antar langkah (mobile vertikal) */}
        <svg
          aria-hidden="true"
          viewBox="0 0 12 220"
          fill="none"
          preserveAspectRatio="none"
          className="pointer-events-none absolute bottom-14 left-9 top-14 w-3 sm:hidden"
        >
          <path
            data-step-line
            d="M6 0 L6 220"
            stroke="#fdba74"
            strokeWidth="2"
            strokeLinecap="round"
          />
        </svg>

        {/* Garis penghubung antar langkah (tablet/desktop horizontal) */}
        <svg
          aria-hidden="true"
          viewBox="0 0 900 16"
          fill="none"
          preserveAspectRatio="none"
          className="pointer-events-none absolute left-[18%] right-[18%] top-[4.2rem] hidden h-4 w-[64%] sm:block"
        >
          <path
            data-step-line
            d="M0 8 C 180 2, 270 14, 450 8 C 630 2, 720 14, 900 8"
            stroke="#fed7aa"
            strokeWidth="2"
            strokeLinecap="round"
          />
        </svg>

        {children}
      </div>
    </section>
  );
}

export function MotionReveal({
  children,
  className,
  delay = 0,
}: {
  children: React.ReactNode;
  className?: string;
  delay?: number;
}) {
  return (
    <motion.div
      initial={{ opacity: 0, y: 18 }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true, amount: 0.05 }}
      transition={{ duration: 0.45, delay, ease: [0.22, 1, 0.36, 1] }}
      className={className}
    >
      {children}
    </motion.div>
  );
}

export function MotionTapCard({
  children,
  className,
  delay = 0,
}: {
  children: React.ReactNode;
  className?: string;
  delay?: number;
}) {
  return (
    <motion.div
      initial={{ opacity: 0, y: 16 }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true, amount: 0.05 }}
      whileTap={{ scale: 0.97 }}
      transition={{ duration: 0.4, delay, ease: [0.22, 1, 0.36, 1] }}
      className={className}
    >
      {children}
    </motion.div>
  );
}
