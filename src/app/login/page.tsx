import type { Metadata } from "next";
import Link from "next/link";
import { desc, eq } from "drizzle-orm";
import { db } from "@/db";
import { inquiries } from "@/db/schema";
import { getCurrentTraveler } from "@/lib/traveler-auth";
import AccountPortal from "@/components/account-portal";

export const dynamic = "force-dynamic";
export const metadata: Metadata = {
  title: "Traveler Login & Sign Up",
  description: "Log in or create an EXTREME WORLD traveler account to view your Northern Pakistan journey inquiries.",
};

type Props = { searchParams: Promise<{ mode?: string }> };

export default async function LoginPage({ searchParams }: Props) {
  const [user, params] = await Promise.all([getCurrentTraveler(), searchParams]);
  const initialMode = params.mode === "signup" ? "signup" : "login";
  const userInquiries = user
    ? await db
        .select()
        .from(inquiries)
        .where(eq(inquiries.email, user.email))
        .orderBy(desc(inquiries.createdAt))
        .catch(() => [])
    : [];

  return (
    <>
      <section className="page-hero">
        <img src="/images/hunza-hero.jpg" alt="Snow-capped mountains of Hunza Valley, Pakistan" />
        <div className="container">
          <div className="breadcrumbs">
            <Link href="/">HOME</Link> / {user ? "YOUR ACCOUNT" : "LOGIN & SIGN UP"}
          </div>
          <span className="eyebrow light-eyebrow"><i />EXTREME WORLD TRAVELERS</span>
          <h1>{user ? <>Your travel <em>space.</em></> : <>Welcome <em>aboard.</em></>}</h1>
          <p>
            {user
              ? "Review your saved Northern Pakistan journey requests and continue planning with our Hunza-rooted travel team."
              : "Sign in to your traveler account or create a profile to keep your tour and custom journey inquiries in one place."}
          </p>
        </div>
      </section>
      <section className="page-content">
        <div className="container">
          <AccountPortal
            user={user}
            inquiries={JSON.parse(JSON.stringify(userInquiries))}
            initialMode={initialMode}
          />
        </div>
      </section>
    </>
  );
}
