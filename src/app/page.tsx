import type { Metadata } from "next";

import { TrustJourney } from "@/components/home-next/trust-journey";
import { createClient } from "@/lib/supabase/server";

const description =
  "Publish AI work, get independent validation, and build trust through reviews and Trust Anchors.";

export const metadata: Metadata = {
  title: "Alvora",
  description,
  openGraph: {
    title: "Alvora",
    description,
  },
};

export default async function HomePage() {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  return (
    <main className="flex flex-1 flex-col">
      <TrustJourney
        publishHref={user ? "/projects/new" : "/register?intent=builder"}
      />
    </main>
  );
}
