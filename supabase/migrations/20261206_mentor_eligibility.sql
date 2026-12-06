-- Mentor is granted. Points can mark eligibility once, and that mark stays.
-- Founding Mentor Council remains is_founding_mentor, invitation-only.
-- review_source is snapshotted at insert from the author's grant, not from points.

ALTER TABLE public.profiles
  ADD COLUMN IF NOT EXISTS mentor_status text NOT NULL DEFAULT 'builder',
  ADD COLUMN IF NOT EXISTS mentor_eligible_at timestamptz,
  ADD COLUMN IF NOT EXISTS mentor_granted_at timestamptz,
  ADD COLUMN IF NOT EXISTS mentor_granted_by uuid;

ALTER TABLE public.profiles
  DROP CONSTRAINT IF EXISTS profiles_mentor_status_check;

ALTER TABLE public.profiles
  ADD CONSTRAINT profiles_mentor_status_check
  CHECK (mentor_status IN ('builder', 'mentor_eligible', 'mentor'));

CREATE INDEX IF NOT EXISTS profiles_mentor_status_idx
  ON public.profiles (mentor_status);

ALTER TABLE public.reviews
  ADD COLUMN IF NOT EXISTS review_source text;

-- Existing council reviews stay mentor reviews. No point total is a grant.
UPDATE public.reviews AS review
SET review_source = CASE
  WHEN EXISTS (
    SELECT 1
    FROM public.profiles AS profile
    WHERE profile.is_founding_mentor
      AND (
        profile.user_id = review.reviewer_id
        OR profile.id = review.reviewer_id
      )
  ) THEN 'mentor'
  ELSE 'builder'
END
WHERE review.review_source IS NULL;

ALTER TABLE public.reviews
  ALTER COLUMN review_source SET DEFAULT 'builder';

ALTER TABLE public.reviews
  ALTER COLUMN review_source SET NOT NULL;

ALTER TABLE public.reviews
  DROP CONSTRAINT IF EXISTS reviews_review_source_check;

ALTER TABLE public.reviews
  ADD CONSTRAINT reviews_review_source_check
  CHECK (review_source IN ('mentor', 'builder'));

CREATE OR REPLACE FUNCTION public.snapshot_review_source()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  founding boolean;
  mentor_state text;
BEGIN
  IF TG_OP = 'UPDATE' THEN
    IF public.is_service_role() THEN
      IF NEW.review_source NOT IN ('mentor', 'builder') THEN
        NEW.review_source := OLD.review_source;
      END IF;
      RETURN NEW;
    END IF;
    NEW.review_source := OLD.review_source;
    RETURN NEW;
  END IF;

  SELECT profile.is_founding_mentor, profile.mentor_status
  INTO founding, mentor_state
  FROM public.profiles AS profile
  WHERE profile.user_id = NEW.reviewer_id
     OR profile.id = NEW.reviewer_id
  ORDER BY CASE WHEN profile.user_id = NEW.reviewer_id THEN 0 ELSE 1 END
  LIMIT 1;

  IF founding IS TRUE OR mentor_state = 'mentor' THEN
    NEW.review_source := 'mentor';
  ELSE
    NEW.review_source := 'builder';
  END IF;

  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS trg_snapshot_review_source ON public.reviews;
CREATE TRIGGER trg_snapshot_review_source
  BEFORE INSERT OR UPDATE ON public.reviews
  FOR EACH ROW
  EXECUTE FUNCTION public.snapshot_review_source();

CREATE OR REPLACE FUNCTION public.protect_profile_privileges()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  IF public.is_service_role() THEN
    RETURN NEW;
  END IF;

  IF TG_OP = 'INSERT' THEN
    NEW.role := 'user';
    NEW.account_status := 'active';
    NEW.is_founding_mentor := false;
    NEW.mentor_status := 'builder';
    NEW.mentor_eligible_at := NULL;
    NEW.mentor_granted_at := NULL;
    NEW.mentor_granted_by := NULL;
    RETURN NEW;
  END IF;

  NEW.role := OLD.role;
  NEW.account_status := OLD.account_status;
  NEW.reputation_score := OLD.reputation_score;
  NEW.is_founding_mentor := OLD.is_founding_mentor;
  NEW.mentor_status := OLD.mentor_status;
  NEW.mentor_eligible_at := OLD.mentor_eligible_at;
  NEW.mentor_granted_at := OLD.mentor_granted_at;
  NEW.mentor_granted_by := OLD.mentor_granted_by;
  RETURN NEW;
END;
$$;

-- One-time eligibility. Reputation decline does not undo it.
-- Account standing must be active to become eligible. It does not remove the mark later.
-- A published project is required. Reviews alone do not qualify.
UPDATE public.profiles AS profile
SET
  mentor_status = 'mentor_eligible',
  mentor_eligible_at = COALESCE(profile.mentor_eligible_at, now())
WHERE profile.mentor_status = 'builder'
  AND profile.mentor_eligible_at IS NULL
  AND profile.account_status = 'active'
  AND COALESCE((
    SELECT SUM(event.points)
    FROM public.reputation_events AS event
    WHERE event.user_id = profile.user_id
       OR event.user_id = profile.id
  ), 0) >= 1000
  AND (
    SELECT COUNT(*)
    FROM public.reviews AS review
    JOIN public.projects AS project ON project.id = review.project_id
    WHERE (
        review.reviewer_id = profile.user_id
        OR review.reviewer_id = profile.id
      )
      AND review.moderation_status = 'visible'
      AND project.owner_id IS DISTINCT FROM review.reviewer_id
  ) >= 3
  AND EXISTS (
    SELECT 1
    FROM public.projects AS owned
    WHERE owned.status = 'published'
      AND (
        owned.owner_id = profile.user_id
        OR owned.owner_id = profile.id
      )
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
      'validation_needs_assignment',
      'mentor_granted'
    )
  );
