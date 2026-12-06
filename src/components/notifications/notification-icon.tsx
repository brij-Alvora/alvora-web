import {
  BadgeCheck,
  Bell,
  CheckCircle2,
  CircleCheck,
  Eye,
  Globe,
  Handshake,
  Heart,
  Inbox,
  Mail,
  MessageSquare,
  PenLine,
  Rocket,
  Shield,
  ShieldAlert,
  Star,
  Trophy,
  UserCheck,
  UserMinus,
  type LucideIcon,
} from "lucide-react";

import type { NotificationType } from "@/lib/notifications/types";

const ICONS: Record<NotificationType, LucideIcon> = {
  review_received: Star,
  validation_completed: BadgeCheck,
  reputation_level_up: Trophy,
  project_published: Rocket,
  support_ticket_updated: MessageSquare,
  support_ticket_resolved: CheckCircle2,
  account_warned: ShieldAlert,
  project_score_updated: Star,
  reputation_increased: Trophy,
  validation_opportunity: PenLine,
  validation_request_accepted: Handshake,
  validation_request_declined: UserMinus,
  review_acknowledged: CircleCheck,
  validation_request_received: Inbox,
  reviewer_assigned: UserCheck,
  review_started: Eye,
  review_invited: Mail,
  review_reminder: Bell,
  review_published: Globe,
  review_appreciated: Heart,
  validation_needs_assignment: Shield,
  mentor_granted: BadgeCheck,
};

export function NotificationIcon({ type }: { type: NotificationType }) {
  const Icon = ICONS[type];
  return (
    <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-muted text-foreground">
      <Icon className="h-4 w-4" aria-hidden />
    </span>
  );
}
