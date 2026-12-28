import { useQuery } from "@tanstack/react-query";
import { showcaseQuery } from "@/lib/showcase";
import { cn } from "@/lib/utils";

const SLOTS = [
  "left-[15%] top-[24%] z-30 w-[46%]",
  "left-[58%] top-0 z-10 w-[40%]",
  "left-[50%] top-[36%] z-20 w-[42%]",
  "left-[18%] top-[62%] z-10 w-[37%]",
];

/** Framed covers of real listings over flat shapes. Decorative only. */
export function CoverCollage({ className }: { className?: string }) {
  const { data: covers = [], isPending } = useQuery(showcaseQuery);
  return (
    <div aria-hidden="true" className={cn("relative aspect-[600/500] w-full", className)}>
      <svg viewBox="0 0 600 500" className="absolute inset-0 size-full">
        <defs>
          <clipPath id="shape-a"><rect x="10" y="14" width="118" height="84" rx="8" /></clipPath>
          <clipPath id="shape-b"><rect x="166" y="34" width="94" height="66" rx="8" /></clipPath>
          <clipPath id="shape-c"><rect x="28" y="134" width="90" height="64" rx="8" /></clipPath>
          <clipPath id="shape-d"><rect x="376" y="410" width="92" height="66" rx="8" /></clipPath>
          <clipPath id="shape-e"><rect x="496" y="404" width="90" height="66" rx="8" /></clipPath>
        </defs>
        <g className="fill-shape">
          <rect x="10" y="14" width="118" height="84" rx="8" />
          <rect x="166" y="34" width="94" height="66" rx="8" />
          <rect x="28" y="134" width="90" height="64" rx="8" />
          <rect x="376" y="410" width="92" height="66" rx="8" />
          <rect x="496" y="404" width="90" height="66" rx="8" />
        </g>
        <g className="fill-shape-strong">
          <path clipPath="url(#shape-a)" d="M10 76C48 48 86 36 128 40v58H10z" />
          <path clipPath="url(#shape-b)" d="M260 60 220 100h40zM166 34h54l-54 42z" />
          <path clipPath="url(#shape-c)" d="M28 186 104 134h14v64H28z" />
          <path clipPath="url(#shape-d)" d="m376 476 92-66v66z" />
          <path clipPath="url(#shape-e)" d="M496 404h40c-22 16-34 38-40 66zM586 430l-34 40h34z" />
        </g>
        <circle cx="40" cy="322" r="8" className="fill-none stroke-tone-amber" strokeWidth="5" />
        <circle cx="56" cy="292" r="4" className="fill-tone-coral" />
        <rect x="62" y="312" width="10" height="10" transform="rotate(45 67 317)" className="fill-tone-coral" />
        <circle cx="574" cy="236" r="5" className="fill-tone-teal" />
      </svg>
      {SLOTS.map((slot, index) => (isPending || covers[index]) && (
        <div key={slot} className={cn("cover-frame absolute rounded-lg bg-card p-[1.4%]", slot)}>
          <div className="aspect-[4/3] overflow-hidden rounded-sm bg-muted">
            {covers[index] && <img src={covers[index]} alt="" width={640} height={480} loading="lazy" className="size-full object-cover" />}
          </div>
        </div>
      ))}
    </div>
  );
}
