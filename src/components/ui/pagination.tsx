import Link from "next/link";
import { ChevronLeft, ChevronRight } from "lucide-react";
import { buttonVariants } from "./button";
import { getLocale } from "@/i18n/server";
import { getTranslations } from "@/i18n";

export default async function Pagination({
  page,
  totalPages,
  total,
  basePath,
  params = {},
}: {
  page: number;
  totalPages: number;
  total: number;
  basePath: string;
  params?: Record<string, string | undefined>;
}) {
  const locale = await getLocale();
  const t = getTranslations(locale);

  function hrefFor(targetPage: number) {
    const search = new URLSearchParams();
    for (const [key, value] of Object.entries(params)) {
      if (value) search.set(key, value);
    }
    search.set("page", String(targetPage));
    return `${basePath}?${search.toString()}`;
  }

  const disabledClass = buttonVariants({
    variant: "outline",
    size: "sm",
    className: "pointer-events-none opacity-50",
  });

  return (
    <div className="flex flex-col gap-3 text-sm sm:flex-row sm:items-center sm:justify-between">
      <span className="text-foreground-subtle">
        {t.common.page} {page} {t.common.of} {totalPages} ({total})
      </span>
      <div className="flex gap-2">
        {page > 1 ? (
          <Link href={hrefFor(page - 1)} className={buttonVariants({ variant: "outline", size: "sm" })}>
            <ChevronLeft className="h-4 w-4" /> {t.common.previous}
          </Link>
        ) : (
          <span aria-disabled="true" className={disabledClass}>
            <ChevronLeft className="h-4 w-4" /> {t.common.previous}
          </span>
        )}
        {page < totalPages ? (
          <Link href={hrefFor(page + 1)} className={buttonVariants({ variant: "outline", size: "sm" })}>
            {t.common.next} <ChevronRight className="h-4 w-4" />
          </Link>
        ) : (
          <span aria-disabled="true" className={disabledClass}>
            {t.common.next} <ChevronRight className="h-4 w-4" />
          </span>
        )}
      </div>
    </div>
  );
}
