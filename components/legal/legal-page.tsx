import Link from "next/link";
import { Wordmark } from "@/components/shell/shell";
import { LEGAL_UPDATED, SUPPORT_EMAIL } from "@/lib/legal";

const PAGES = [
  { href: "/privacy/", label: "Privacy" },
  { href: "/terms/", label: "Terms" },
  { href: "/refunds/", label: "Refunds" },
];

export function LegalPage({ title, intro, children }: { title: string; intro: string; children: React.ReactNode }) {
  return (
    <div className="mx-auto max-w-[760px] px-5 pb-20 pt-6 sm:px-8">
      <nav className="flex flex-wrap items-center justify-between gap-4">
        <Link href="/" aria-label="Cadence home"><Wordmark /></Link>
        <div className="flex gap-5 text-[14px] text-ink-2">
          {PAGES.map((p) => <Link key={p.href} href={p.href} className="hover:text-ink">{p.label}</Link>)}
        </div>
      </nav>
      <header className="mt-14">
        <h1 className="display text-[40px] leading-[1.05] sm:text-[52px]">{title}</h1>
        <p className="mt-3 text-[14px] text-ink-3">Last updated {LEGAL_UPDATED}</p>
        <p className="mt-6 text-[17px] leading-relaxed text-ink-2">{intro}</p>
      </header>
      <article className="legal mt-10 space-y-8 text-[16px] leading-[1.7]">{children}</article>
      <footer className="mt-16 border-t border-line pt-6 text-[14px] text-ink-2">
        Questions? <Contact />.
      </footer>
    </div>
  );
}

export function Section({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <section>
      <h2 className="text-[20px] font-bold">{title}</h2>
      <div className="mt-3 space-y-3 text-ink-2 [&_b]:text-ink [&_li]:pl-1 [&_ul]:list-disc [&_ul]:space-y-2 [&_ul]:pl-5">{children}</div>
    </section>
  );
}

export function Contact() {
  return SUPPORT_EMAIL
    ? <>Write to us at <a href={`mailto:${SUPPORT_EMAIL}`} className="font-medium text-ink underline underline-offset-4">{SUPPORT_EMAIL}</a></>
    : <>Contact us through the developer contact on our Google Play listing</>;
}
