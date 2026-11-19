import Link from "next/link";
import { categoryName, conditionName, zoneName } from "@/lib/constants";

type Props = {
  id: string;
  title: string;
  price: number;
  category: string;
  condition: string;
  zone: string;
  hasPhoto: boolean;
};

export default function ListingCard({ id, title, price, category, condition, zone, hasPhoto }: Props) {
  return (
    <Link
      href={`/listings/${id}`}
      className="group flex flex-col overflow-hidden rounded-lg border border-neutral-200 hover:border-neutral-400"
    >
      <div className="aspect-[4/3] w-full bg-neutral-100">
        {hasPhoto ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img
            src={`/api/listings/${id}/photo`}
            alt={title}
            className="h-full w-full object-cover"
            loading="lazy"
          />
        ) : (
          <div className="flex h-full items-center justify-center text-xs text-neutral-400">
            {categoryName(category)}
          </div>
        )}
      </div>
      <div className="flex flex-1 flex-col gap-1 p-3">
        <p className="line-clamp-2 text-sm font-medium group-hover:underline">{title}</p>
        <p className="text-base font-semibold">HK${price}</p>
        <p className="mt-auto text-xs text-neutral-500">
          {conditionName(condition)} · {zoneName(zone)}
        </p>
      </div>
    </Link>
  );
}
