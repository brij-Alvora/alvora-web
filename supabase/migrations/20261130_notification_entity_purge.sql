-- Remove notifications whose target rows were deleted (no FK from notifications
-- to validation_requests / projects / reviews). Keep future deletes in sync.

CREATE OR REPLACE FUNCTION public.purge_notifications_for_deleted_entity()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  deleted_id text := OLD.id::text;
BEGIN
  DELETE FROM public.notifications
  WHERE entity_id = deleted_id
     OR source_id = deleted_id
     OR href = '/validations/' || deleted_id
     OR href LIKE '/validations/' || deleted_id || '/%'
     OR href = '/projects/' || deleted_id
     OR href LIKE '/projects/' || deleted_id || '/%'
     OR href LIKE '%/' || deleted_id
     OR href LIKE '%/' || deleted_id || '/%';
  RETURN OLD;
END;
$$;

DROP TRIGGER IF EXISTS trg_purge_notifications_validation_requests
  ON public.validation_requests;
CREATE TRIGGER trg_purge_notifications_validation_requests
  AFTER DELETE ON public.validation_requests
  FOR EACH ROW
  EXECUTE FUNCTION public.purge_notifications_for_deleted_entity();

DROP TRIGGER IF EXISTS trg_purge_notifications_projects
  ON public.projects;
CREATE TRIGGER trg_purge_notifications_projects
  AFTER DELETE ON public.projects
  FOR EACH ROW
  EXECUTE FUNCTION public.purge_notifications_for_deleted_entity();

DROP TRIGGER IF EXISTS trg_purge_notifications_reviews
  ON public.reviews;
CREATE TRIGGER trg_purge_notifications_reviews
  AFTER DELETE ON public.reviews
  FOR EACH ROW
  EXECUTE FUNCTION public.purge_notifications_for_deleted_entity();

DELETE FROM public.notifications n
WHERE (
  n.entity_type = 'validation_request'
  AND n.entity_id IS NOT NULL
  AND NOT EXISTS (
    SELECT 1 FROM public.validation_requests vr
    WHERE vr.id::text = n.entity_id
  )
)
OR (
  n.entity_type = 'project'
  AND n.entity_id IS NOT NULL
  AND NOT EXISTS (
    SELECT 1 FROM public.projects p
    WHERE p.id::text = n.entity_id
  )
)
OR (
  n.entity_type = 'review'
  AND n.entity_id IS NOT NULL
  AND NOT EXISTS (
    SELECT 1 FROM public.reviews r
    WHERE r.id::text = n.entity_id
  )
)
OR (
  n.href ~ '^/validations/[0-9a-fA-F-]{36}'
  AND NOT EXISTS (
    SELECT 1 FROM public.validation_requests vr
    WHERE n.href = '/validations/' || vr.id
       OR n.href LIKE '/validations/' || vr.id || '/%'
  )
);
