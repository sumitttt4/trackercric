import type { Metadata } from "next";
import Link from "next/link";
import { Contact, LegalPage, Section } from "@/components/legal/legal-page";
import { LEGAL_NAME } from "@/lib/legal";

export const metadata: Metadata = { title: "Privacy Policy · Cadence", description: "What Cadence collects, why, who it's shared with, and how to delete it." };

export default function PrivacyPage() {
  return (
    <LegalPage title="Privacy Policy" intro={`Cadence is run by ${LEGAL_NAME} ("we"). This policy explains what the Cadence app and website collect, why, who it is shared with, and the choices you have. We don't sell your data and we don't show ads.`}>
      <Section title="What we collect">
        <p>Only what you enter or what the app needs to work:</p>
        <ul>
          <li><b>Profile:</b> your name, sport and role, body weight if you add it, wake time, sleep target and time zone.</li>
          <li><b>Wellbeing and training:</b> morning check-ins (sleep, stress, fatigue, soreness, mood notes), training sessions (type, minutes, effort), pain and injury logs, and notes you write.</li>
          <li><b>Planning:</b> habits, to-dos, day blocks and alarms, goals and milestones.</li>
          <li><b>Coach chats:</b> the messages you send to Coach and its replies.</li>
          <li><b>Account and billing:</b> an anonymous account ID, your plan and trial dates, and subscription status from our payment provider. We never see or store your card or UPI details.</li>
          <li><b>Notifications:</b> if you turn on background alerts, a push token for your device.</li>
        </ul>
        <p>Pain, sleep and wellbeing logs are health-related information. We use them only to show your trends, work out your readiness, and answer your questions in Coach.</p>
      </Section>

      <Section title="Where it's stored">
        <ul>
          <li><b>On your device by default.</b> Without a cloud account, everything stays in the app's storage on your phone or browser.</li>
          <li><b>Cloud sync.</b> When sync is on, your data is stored with our database provider, Supabase, under an anonymous account. Database rules mean only your account can read or change your rows.</li>
        </ul>
      </Section>

      <Section title="Who we share it with">
        <p>We share data only with the services that run Cadence, and only what they need:</p>
        <ul>
          <li><b>AI providers (Coach AI on Pro):</b> when you message Coach AI, your message and the parts of your history it needs (for example recent check-ins, training load or pain logs) are sent to Google (Gemini) or xAI (Grok) to write the reply. The on-device coach on Basic sends nothing.</li>
          <li><b>Supabase:</b> stores your data when cloud sync is on.</li>
          <li><b>Dodo Payments:</b> processes Pro subscriptions as our merchant of record and handles your payment details under its own privacy policy.</li>
          <li><b>Push services:</b> Google and browser push services deliver background alerts. They see the alert text and your push token.</li>
          <li><b>Legal reasons:</b> if the law requires it, or to protect someone's safety.</li>
        </ul>
        <p>We don't sell your data, use it for advertising, or share it with coaches, teams or physios unless you choose to (for example by exporting the physio report yourself).</p>
      </Section>

      <Section title="How long we keep it">
        <p>We keep your data while you use Cadence. When you delete it, it's removed from the app and from cloud sync straight away, and from backups within 30 days. We keep billing records for as long as tax law requires.</p>
      </Section>

      <Section title="Your choices and rights">
        <ul>
          <li><b>See and correct it:</b> everything you've logged is visible and editable in the app.</li>
          <li><b>Delete it:</b> open Profile and choose <b>Delete my data</b>. This erases your data on the device and in the cloud, including your account. You can also ask us to do it.</li>
          <li><b>Notifications:</b> turn alerts off in Profile or your phone's settings at any time.</li>
          <li><b>Withdraw consent:</b> stop using Coach AI or delete your data whenever you like.</li>
        </ul>
        <p>Under India's Digital Personal Data Protection Act, 2023 and similar laws, you can ask to access, correct or erase your data, and raise a grievance. <Contact /> and we'll reply within 30 days.</p>
      </Section>

      <Section title="Children">
        <p>Cadence is made for young athletes, so we treat everyone under 18 as a child, as India&apos;s Digital Personal Data Protection Act does.</p>
        <ul>
          <li>Cadence isn&apos;t available to children under 13.</li>
          <li>For athletes aged 13 to 17, the app asks for a parent or guardian&apos;s name, phone or email, and agreement before it saves anything. We record when they agreed.</li>
          <li>We don&apos;t track children&apos;s behaviour across apps or websites, show them advertising, or sell or share their data for marketing.</li>
          <li>The AI coach stays off for under-18s until a parent or guardian turns it on in Profile. When it&apos;s on, an athlete&apos;s messages and recent entries are sent to our AI provider only to answer them.</li>
          <li>A parent or guardian can ask us to see, correct or delete their child&apos;s data at any time, or delete it themselves from Profile.</li>
          <li>If you believe a child has used Cadence without a parent&apos;s agreement, contact us and we&apos;ll delete their data.</li>
        </ul>
      </Section>

      <Section title="Security">
        <p>Data is encrypted in transit, cloud data is protected by per-account access rules, and server keys are never shipped in the app. No system is perfectly secure, so keep your device locked.</p>
      </Section>

      <Section title="Not medical advice">
        <p>Cadence tracks training and wellbeing and does not diagnose. See our <Link href="/terms/" className="underline underline-offset-4">Terms of Service</Link>.</p>
      </Section>

      <Section title="Changes">
        <p>If we change this policy in a way that matters, we'll tell you in the app before it takes effect.</p>
      </Section>
    </LegalPage>
  );
}
