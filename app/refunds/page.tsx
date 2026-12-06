import type { Metadata } from "next";
import { Contact, LegalPage, Section } from "@/components/legal/legal-page";
import { PRO_PRICE_INR, TRIAL_DAYS } from "@/lib/plan";

export const metadata: Metadata = { title: "Refunds and cancellation · Cadence", description: "How to cancel Cadence Pro and when you can get a refund." };

export default function RefundsPage() {
  return (
    <LegalPage title="Refunds and cancellation" intro={`Pro is ₹${PRO_PRICE_INR} a month and you can cancel whenever you like. Here's how cancelling and refunds work.`}>
      <Section title="Try before you pay">
        <p>Every new account gets {TRIAL_DAYS} days of Pro free, with no card needed, so you can decide before paying anything.</p>
      </Section>
      <Section title="Cancelling">
        <ul>
          <li>Cancel from the Plan screen in the app, or from the link in your Dodo Payments receipt.</li>
          <li>You keep Pro until the end of the month you've paid for. After that you move to Basic and all your data stays.</li>
          <li>Cancelling stops future charges. It doesn't refund the current month.</li>
        </ul>
      </Section>
      <Section title="Refunds">
        <ul>
          <li><b>Charged by mistake</b> (for example twice, or after you cancelled): you'll get a full refund for that charge.</li>
          <li><b>Pro didn't work for you:</b> ask within 7 days of a payment and we'll refund it.</li>
          <li>Otherwise we don't refund part-used months, except where the law requires it.</li>
          <li>Approved refunds go back to your original payment method, usually within 5–10 working days.</li>
        </ul>
      </Section>
      <Section title="Ask for a refund">
        <p><Contact />, with the email used at checkout and the payment date.</p>
      </Section>
    </LegalPage>
  );
}
