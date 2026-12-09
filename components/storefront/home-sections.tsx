import type { ReactNode } from "react";

export function HeroAccentWord({ children }: { children: ReactNode }) {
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
          d="M3 13 C 58 4, 152 3, 217 11"
          stroke="#ff9e53"
          strokeWidth="4.5"
          strokeLinecap="round"
        />
        <path
          d="M28 16 C 95 10, 165 11, 206 15"
          stroke="#fed7aa"
          strokeWidth="2.5"
          strokeLinecap="round"
        />
      </svg>
    </span>
  );
}

export function HeroSection({ children }: { children: ReactNode }) {
  return (
    <section className="relative overflow-hidden border-b border-ink-100 bg-gradient-to-b from-brand-50 via-cream to-cream">
      <div className="noise-bg absolute inset-0 opacity-60" aria-hidden="true" />
      <svg
        aria-hidden="true"
        viewBox="0 0 1200 620"
        fill="none"
        preserveAspectRatio="none"
        className="pointer-events-none absolute inset-0 h-full w-full opacity-55"
      >
        <path
          d="M-40 120 C 180 40, 380 210, 620 110 C 860 15, 1020 165, 1240 85"
          stroke="#fdba74"
          strokeWidth="1.5"
        />
        <path
          d="M-40 490 C 210 560, 440 410, 720 500 C 940 570, 1090 440, 1240 490"
          stroke="#fed7aa"
          strokeWidth="1.5"
        />
      </svg>
      {children}
    </section>
  );
}

export function StepsSection({ children }: { children: ReactNode }) {
  return (
    <section className="border-y border-ink-100 bg-white">
      <div className="container-page relative py-10 sm:py-12">
        <svg
          aria-hidden="true"
          viewBox="0 0 12 220"
          fill="none"
          preserveAspectRatio="none"
          className="pointer-events-none absolute bottom-14 left-9 top-14 w-3 sm:hidden"
        >
          <path
            d="M6 0 L6 220"
            stroke="#fdba74"
            strokeWidth="2"
            strokeLinecap="round"
          />
        </svg>
        <svg
          aria-hidden="true"
          viewBox="0 0 900 16"
          fill="none"
          preserveAspectRatio="none"
          className="pointer-events-none absolute left-[18%] right-[18%] top-[4.2rem] hidden h-4 w-[64%] sm:block"
        >
          <path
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

export function ContentBlock({
  children,
  className,
}: {
  children: ReactNode;
  className?: string;
}) {
  return <div className={className}>{children}</div>;
}

export function FeatureTile({
  children,
  className,
}: {
  children: ReactNode;
  className?: string;
}) {
  return <div className={className}>{children}</div>;
}
