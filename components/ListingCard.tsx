import Link from "next/link";
import { MapPin } from "lucide-react";
import { categoryName, conditionName } from "@/lib/constants";
import { timeAgo } from "@/lib/dates";

type Props = {
  id: string;
  title: string;
  price: number;
  category: string;
  condition: string;
  hasPhoto: boolean;
  postedAt: Date;
};

export default function ListingCard({
  id,
  title,
  price,
  category,
  condition,
  hasPhoto,
  postedAt,
}: Props) {
  return (
    <Link
      href={`/listings/${id}`}
      className="group flex min-w-0 flex-col overflow-hidden rounded-xl border border-neutral-200 bg-white shadow-sm transition hover:-translate-y-0.5 hover:border-neutral-300 hover:shadow-md"
    >
      <div className="relative aspect-square w-full bg-neutral-100 sm:aspect-[4/3]">
        {hasPhoto ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img
            src={`/api/listings/${id}/thumb`}
            alt={title}
            className="h-full w-full object-cover"
            loading="lazy"
          />
        ) : (
          <div className="flex h-full items-center justify-center text-xs text-neutral-400">
            {categoryName(category)}
          </div>
        )}
        {hasPhoto && (
          <span className="absolute left-2 top-2 max-w-[calc(100%-1rem)] truncate rounded-full bg-white/95 px-2 py-1 text-[10px] font-medium text-neutral-700 shadow-sm">
            {categoryName(category)}
          </span>
        )}
      </div>
      <div className="flex flex-1 flex-col p-2.5 sm:p-3">
        <p className="line-clamp-2 min-h-9 text-xs font-medium group-hover:underline sm:min-h-10 sm:text-sm">
          {title}
        </p>
        <p className="mt-1 text-base font-bold tracking-tight sm:text-lg">HK${price}</p>
        <div className="mt-1 flex items-center justify-between gap-1 text-[10px] text-neutral-500 sm:text-xs">
          <span className="truncate">{conditionName(condition)}</span>
          <span className="shrink-0" title={postedAt.toLocaleString()}>{timeAgo(postedAt)}</span>
        </div>
        <p className="mt-2 inline-flex items-center gap-1 text-[10px] text-neutral-500 sm:text-xs">
          <MapPin className="h-3.5 w-3.5 shrink-0" aria-hidden />
          Campus pickup
        </p>
      </div>
    </Link>
  );
}
