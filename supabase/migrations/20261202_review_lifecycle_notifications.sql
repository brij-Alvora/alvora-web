-- Review lifecycle notifications.
-- Adds assignment timestamps, the Assigned and Reviewed statuses,
-- notification categories, and the lifecycle event types.
-- In-app rows stay in public.notifications. Email uses the existing
-- channel and email_status columns.
--
-- Existing data is kept:
-- * No DELETE.
-- * validation_requests.status is not rewritten. open stays open,
--   in_review stays in_review, and completed stays completed.
-- * New request columns are nullable, so current rows remain valid.
-- * Notification rows are not removed. category is filled only where null.

ALTER TABLE public.validation_requests
  ADD COLUMN IF NOT EXISTS assigned_reviewer_id uuid,
  ADD COLUMN IF NOT EXISTS assigned_at timestamptz,
  ADD COLUMN IF NOT EXISTS review_started_at timestamptz,
  ADD COLUMN IF NOT EXISTS reviewed_at timestamptz,
  ADD COLUMN IF NOT EXISTS last_reminded_at timestamptz;

ALTER TABLE public.validation_requests
  DROP CONSTRAINT IF EXISTS validation_requests_assigned_reviewer_id_fkey;

ALTER TABLE public.validation_requests
  ADD CONSTRAINT validation_requests_assigned_reviewer_id_fkey
  FOREIGN KEY (assigned_reviewer_id) REFERENCES auth.users (id) ON DELETE SET NULL;

ALTER TABLE public.validation_requests
  DROP CONSTRAINT IF EXISTS validation_requests_status_check;

ALTER TABLE public.validation_requests
  ADD CONSTRAINT validation_requests_status_check
  CHECK (status IN ('open', 'assigned', 'in_review', 'reviewed', 'completed'));

ALTER TABLE public.profiles
  ADD COLUMN IF NOT EXISTS reviewer_intent boolean NOT NULL DEFAULT false;

CREATE INDEX IF NOT EXISTS profiles_reviewer_intent_idx
  ON public.profiles (reviewer_intent)
  WHERE reviewer_intent = true;

CREATE INDEX IF NOT EXISTS validation_requests_assignee_idx
  ON public.validation_requests (assigned_reviewer_id, status)
  WHERE assigned_reviewer_id IS NOT NULL;

CREATE INDEX IF NOT EXISTS validation_requests_reminder_idx
  ON public.validation_requests (status, assigned_at)
  WHERE assigned_reviewer_id IS NOT NULL;

ALTER TABLE public.notifications
  ADD COLUMN IF NOT EXISTS category text;

ALTER TABLE public.notifications
  DROP CONSTRAINT IF EXISTS notifications_category_check;

ALTER TABLE public.notifications
  ADD CONSTRAINT notifications_category_check
  CHECK (
    category IS NULL
    OR category IN ('builder', 'reviewer', 'mentor', 'system')
  );

ALTER TABLE public.notifications
  DROP CONSTRAINT IF EXISTS notifications_type_check;

ALTER TABLE public.notifications
  ADD CONSTRAINT notifications_type_check CHECK (
    type IN (
      'review_received',
      'validation_completed',
      'reputation_level_up',
      'project_published',
      'support_ticket_updated',
      'support_ticket_resolved',
      'account_warned',
      'project_score_updated',
      'reputation_increased',
      'validation_opportunity',
      'validation_request_accepted',
      'validation_request_declined',
      'review_acknowledged',
      'validation_request_received',
      'reviewer_assigned',
      'review_started',
      'review_invited',
      'review_reminder',
      'review_published',
      'review_appreciated',
      'validation_needs_assignment'
    )
  );

-- Reminders repeat after another quiet period, so they are not oneshot.
DROP INDEX IF EXISTS public.notifications_oneshot_key;

CREATE UNIQUE INDEX notifications_oneshot_key
  ON public.notifications (user_id, type, entity_type, entity_id)
  WHERE entity_id IS NOT NULL
    AND type NOT IN ('support_ticket_updated', 'review_reminder');

CREATE INDEX IF NOT EXISTS notifications_email_pending_idx
  ON public.notifications (created_at)
  WHERE email_status = 'pending';

CREATE INDEX IF NOT EXISTS notifications_user_category_created_idx
  ON public.notifications (user_id, category, created_at DESC);

UPDATE public.notifications
SET category = CASE
  WHEN type IN (
    'review_received',
    'validation_completed',
    'project_published',
    'project_score_updated',
    'validation_request_accepted',
    'validation_request_declined',
    'validation_request_received',
    'reviewer_assigned',
    'review_started'
  ) THEN 'builder'
  WHEN type IN (
    'validation_opportunity',
    'review_acknowledged',
    'review_invited',
    'review_reminder',
    'review_published'
  ) THEN 'reviewer'
  WHEN type IN ('review_appreciated') THEN 'mentor'
  ELSE 'system'
END
WHERE category IS NULL;
