import { TrackAcquisitionEvent } from "@/components/analytics/track-event";
import { AuthShell } from "@/components/layout/auth-shell";
import { RegisterForm } from "@/components/auth/register-form";
import { firstParam, type SearchValues } from "@/lib/admin/params";
import { safeNextPath } from "@/lib/auth/next-path";
import { REGISTER_GUIDANCE } from "@/lib/content/beta-guidance";
import { parseFlywheelIntent } from "@/lib/onboarding/flywheel";

export const metadata = {
  title: "Create account · Alvora",
};

type PageProps = {
  searchParams: Promise<SearchValues>;
};

export default async function RegisterPage({ searchParams }: PageProps) {
  const params = await searchParams;
  const nextPath = safeNextPath(firstParam(params, "next") || "/profile/edit");
  const intent = parseFlywheelIntent(firstParam(params, "intent"));
  const reviewer = intent === "reviewer";

  return (
    <AuthShell
      title={
        reviewer
          ? REGISTER_GUIDANCE.reviewerTitle
          : REGISTER_GUIDANCE.defaultTitle
      }
      description={
        reviewer
          ? REGISTER_GUIDANCE.reviewerDescription
          : REGISTER_GUIDANCE.defaultDescription
      }
      note={REGISTER_GUIDANCE.note}
    >
      <TrackAcquisitionEvent eventName="signup_started" />
      <RegisterForm nextPath={nextPath} />
    </AuthShell>
  );
}
