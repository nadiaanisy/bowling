-- A cascading league delete removes the league row before its handicap rows.
-- Do not write audit rows that reference a league that is already being deleted.
CREATE OR REPLACE FUNCTION public.audit_handicap_setting_change()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  IF TG_OP = 'INSERT' THEN
    INSERT INTO public.handicap_change_history (
      league_id, entity_type, entity_id, action, before_values, after_values, actor_id
    ) VALUES (
      NEW.league_id, 'handicap_rule', NEW.id, 'created', NULL, to_jsonb(NEW), auth.uid()
    );
    RETURN NEW;
  ELSIF TG_OP = 'UPDATE' THEN
    IF (to_jsonb(OLD) - 'updated_at') IS DISTINCT FROM (to_jsonb(NEW) - 'updated_at') THEN
      INSERT INTO public.handicap_change_history (
        league_id, entity_type, entity_id, action, before_values, after_values, actor_id
      ) VALUES (
        NEW.league_id, 'handicap_rule', NEW.id, 'updated', to_jsonb(OLD), to_jsonb(NEW), auth.uid()
      );
    END IF;
    RETURN NEW;
  ELSIF TG_OP = 'DELETE' THEN
    IF EXISTS (
      SELECT 1
      FROM public.leagues AS league
      WHERE league.id = OLD.league_id
    ) THEN
      INSERT INTO public.handicap_change_history (
        league_id, entity_type, entity_id, action, before_values, after_values, actor_id
      ) VALUES (
        OLD.league_id, 'handicap_rule', OLD.id, 'deleted', to_jsonb(OLD), NULL, auth.uid()
      );
    END IF;
    RETURN OLD;
  END IF;

  RETURN NULL;
END;
$$;

-- Remove the legacy duplicate trigger; the guarded trigger above remains active.
DROP TRIGGER IF EXISTS audit_handicap_settings_changes
  ON public.handicap_settings;
