import type { Metadata } from "next";
import Link from "next/link";
import { Contact, LegalPage, Section } from "@/components/legal/legal-page";
import { LEGAL_NAME } from "@/lib/legal";
import { PRO_PRICE_INR, TRIAL_DAYS } from "@/lib/plan";

export const metadata: Metadata = { title: "Terms of Service · Cadence", description: "The rules for using Cadence, including the medical disclaimer and subscription terms." };

export default function TermsPage() {
  return (
    <LegalPage title="Terms of Service" intro={`These terms are an agreement between you and ${LEGAL_NAME} about using the Cadence app and website. By using Cadence you agree to them.`}>
      <Section title="Cadence is not medical advice">
        <p><b>Cadence is a training and wellbeing tracker, not a medical device.</b> Readiness zones, workload ratios, physio alerts and anything Coach says are general information based on what you log. They don't diagnose, treat or prevent any condition, and they don't replace a doctor, physiotherapist, dietitian or coach.</p>
        <ul>
          <li>Get professional advice before changing training, diet or supplements, and for any injury or pain.</li>
          <li>Stop exercising and get medical help straight away for chest pain, fainting, breathlessness, a head injury, numbness or anything that feels urgent.</li>
          <li>Coach AI can be wrong. Check anything important with a qualified professional.</li>
        </ul>
      </Section>

      <Section title="Who can use Cadence">
        <p>You must be at least 13. If you're under 18, you need a parent or guardian's permission, and they accept these terms for you.</p>
      </Section>

      <Section title="Your account and data">
        <p>You own what you log. You let us store and process it only to run Cadence for you, as set out in our <Link href="/privacy/" className="underline underline-offset-4">Privacy Policy</Link>. Keep your device secure; anyone with access to it can see your data.</p>
      </Section>

      <Section title="Plans, trial and billing">
        <ul>
          <li><b>Basic</b> is free.</li>
          <li><b>Pro</b> costs ₹{PRO_PRICE_INR} a month (taxes may apply) and renews automatically each month until you cancel.</li>
          <li>New accounts get a <b>{TRIAL_DAYS}-day Pro trial</b> with no card. When it ends you move to Basic unless you subscribe; nothing is deleted.</li>
          <li>Payments are processed by Dodo Payments as merchant of record, under its terms.</li>
          <li>You can cancel at any time and keep Pro until the end of the period you've paid for. See <Link href="/refunds/" className="underline underline-offset-4">Refunds and cancellation</Link>.</li>
          <li>We may change prices with at least 30 days' notice. A new price applies from your next renewal after the notice.</li>
        </ul>
      </Section>

      <Section title="Fair use">
        <p>Don't misuse Cadence: no reverse-engineering, overloading or attacking the service, scraping other people's data, or using Coach to produce harmful or illegal content. We may suspend accounts that do.</p>
      </Section>

      <Section title="Availability and changes">
        <p>We work to keep Cadence running but can't promise it will always be available or error-free. Alarms and notifications depend on your phone's settings, battery and network, so don't rely on Cadence alone for anything critical. We may add, change or remove features, and will give notice before removing a paid feature.</p>
      </Section>

      <Section title="Liability">
        <p>To the extent the law allows, Cadence is provided "as is", and we aren't liable for injuries, losses or decisions based on the app's information. Our total liability for any claim is limited to what you paid us in the 12 months before it. Nothing in these terms limits rights you have under consumer protection law.</p>
      </Section>

      <Section title="Ending">
        <p>You can stop using Cadence and delete your data at any time from Profile. We may end these terms if you seriously break them.</p>
      </Section>

      <Section title="Law and disputes">
        <p>These terms are governed by the laws of India. We'll try to resolve any issue informally first: <Contact />.</p>
      </Section>
    </LegalPage>
  );
}
