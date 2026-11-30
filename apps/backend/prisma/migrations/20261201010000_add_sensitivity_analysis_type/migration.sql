BEGIN;

DO $$
DECLARE
  expected_migrator name;
BEGIN
  IF current_database() = 'pronexia_test' THEN
    expected_migrator := 'pronexia_test_migrator';
  ELSIF current_database() = 'pronexia_dev' THEN
    expected_migrator := 'pronexia_dev_migrator';
  ELSE
    RAISE EXCEPTION 'Refusing sensitivity analysis-type migration on unapproved database';
  END IF;

  IF current_user <> expected_migrator THEN
    RAISE EXCEPTION 'Refusing sensitivity analysis-type migration for unexpected role';
  END IF;
END $$;

ALTER TABLE public.experiment_runs
  DROP CONSTRAINT experiment_runs_analysis_type_check,
  ADD CONSTRAINT experiment_runs_analysis_type_check
    CHECK (analysis_type IN ('ANALYSIS', 'COMPARISON', 'FEASIBILITY', 'INVERSE_PRICING', 'SENSITIVITY'));

COMMIT;
