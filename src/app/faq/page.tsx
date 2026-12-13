import Link from "next/link";

import { FAQ_ITEMS } from "@/lib/content/beta-guidance";
import { SUPPORT_MAILTO, SUPPORT_EMAIL } from "@/lib/legal/contact";

export const metadata = {
  title: "FAQ · Alvora",
  description:
    "Answers for first-time builders joining Alvora beta: publishing, validation, Trust Anchors, and recognition.",
};

export default function FaqPage() {
  return (
    <article className="mx-auto w-full max-w-3xl space-y-8 px-4 py-10 sm:px-6 sm:py-14">
      <header className="space-y-2">
        <h1 className="text-3xl font-semibold tracking-tight">FAQ</h1>
        <p className="text-sm leading-6 text-muted-foreground">
          Short answers for builders joining Alvora during beta. Prefer action
          pages when you are ready to publish or request validation.
        </p>
      </header>

      <div className="space-y-3">
        {FAQ_ITEMS.map((item) => (
          <details
            key={item.question}
            className="group rounded-lg border border-border/70 bg-card/40 px-4 py-3"
          >
            <summary className="cursor-pointer list-none text-sm font-medium tracking-tight text-foreground marker:content-none [&::-webkit-details-marker]:hidden">
              <span className="flex items-start justify-between gap-3">
                <span>{item.question}</span>
                <span
                  aria-hidden
                  className="mt-0.5 shrink-0 text-muted-foreground transition group-open:rotate-45"
                >
                  +
                </span>
              </span>
            </summary>
            <p className="mt-3 text-sm leading-6 text-muted-foreground">
              {item.answer}
            </p>
          </details>
        ))}
      </div>

      <p className="text-sm text-muted-foreground">
        Still stuck?{" "}
        <Link href="/support" className="underline underline-offset-4">
          Open Support
        </Link>{" "}
        or email{" "}
        <a href={SUPPORT_MAILTO} className="underline underline-offset-4">
          {SUPPORT_EMAIL}
        </a>
        .
      </p>
    </article>
  );
}
