import Link from "next/link";
import { BrandMark } from "@/components/BrandMark";
import { ArrowRightIcon } from "@/components/icons";

export default function NotFound() {
  return (
    <main className="atmosphere flex min-h-dvh flex-col justify-center px-6 py-16 sm:px-10">
      <div className="mx-auto w-full max-w-6xl">
        <div className="max-w-xl">
          <BrandMark size={40} />
          <p className="mt-8 text-sm font-semibold text-accent">Not available</p>
          <h1 className="mt-2 font-display text-[clamp(2.25rem,5vw,3.25rem)] leading-[1.02] font-[680] tracking-[-0.035em] text-ink">
            This page isn&apos;t available
          </h1>
          <p className="mt-4 max-w-md text-base leading-relaxed text-muted sm:text-[17px]">
            The document may not exist, or it hasn&apos;t been shared with you. Ask the owner for
            access if you think this is a mistake.
          </p>
          <Link
            href="/dashboard"
            className="group mt-8 inline-flex h-11 items-center gap-2 rounded-lg bg-ink px-4 text-[15px] font-semibold text-white transition-colors duration-150 hover:bg-ink-soft"
          >
            Back to documents
            <ArrowRightIcon className="size-4 transition-transform duration-200 group-hover:translate-x-0.5" />
          </Link>
        </div>
      </div>
    </main>
  );
}
