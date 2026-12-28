import { useQuery } from "@tanstack/react-query";
import { showcaseQuery } from "@/lib/showcase";
import { cn } from "@/lib/utils";

const LOOKS = [
  { wash: "bg-wash-peach", covers: [1, 2], left: "left-[9%] top-[17%] -rotate-3", right: "right-[8%] bottom-[14%] rotate-2" },
  { wash: "bg-wash-mint", covers: [4, 3], left: "left-[8%] bottom-[14%] rotate-2", right: "right-[9%] top-[15%] -rotate-2" },
  { wash: "bg-wash-lilac", covers: [0, 5], left: "left-[9%] top-[14%] rotate-1", right: "right-[8%] bottom-[15%] -rotate-3" },
];

/** Guide illustration: two real covers on a flat colour. Decorative only. */
export function GuideArt({ index }: { index: number }) {
  const { data: covers = [] } = useQuery(showcaseQuery);
  const look = LOOKS[index % LOOKS.length] ?? LOOKS[0]!;
  return (
    <div aria-hidden="true" className={cn("relative aspect-[16/10] overflow-hidden rounded-xl", look.wash)}>
      {[look.left, look.right].map((position, i) => {
        const cover = covers[look.covers[i] ?? 0];
        return cover && (
          <div key={position} className={cn("cover-frame absolute w-[46%] rounded-md bg-card p-[1.5%]", position)}>
            <img src={cover} alt="" width={640} height={480} loading="lazy" className="aspect-[4/3] w-full rounded-sm object-cover" />
          </div>
        );
      })}
    </div>
  );
}
