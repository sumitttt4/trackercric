"use client";
import { Mascot } from "@/components/mascot";
import Link from "next/link";
import { usePlan } from "@/lib/billing";
import { PRO_PRICE_INR } from "@/lib/plan";

/** Shows children on Pro or trial; otherwise a quiet locked panel with the reason to upgrade. */
export function ProGate({ title, children, why }: { title: string; why: string; children: React.ReactNode }) {
  const { pro } = usePlan();
  if (pro) return <>{children}</>;
  return (
    <section className="panel flex flex-col items-start gap-3 p-6 sm:flex-row sm:items-center">
      <Mascot pose="stretch" size={84} className="-my-2" />
      <div className="flex-1">
        <h2 className="text-[16px] font-bold">{title} is on Pro</h2>
        <p className="mt-1 max-w-[56ch] text-[14px] text-ink-2">{why}</p>
      </div>
      <Link href="/pricing" className="inline-flex h-10 items-center rounded-full bg-ink px-5 text-[14px] font-semibold text-on-ink">
        Upgrade for ₹{PRO_PRICE_INR}
      </Link>
    </section>
  );
}
