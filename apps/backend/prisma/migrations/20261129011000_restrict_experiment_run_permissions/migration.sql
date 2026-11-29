DO $$
DECLARE
  app_role name;
BEGIN
  IF current_database() = 'pronexia_test' THEN
    app_role := 'pronexia_test_app';
  ELSIF current_database() = 'pronexia_dev' THEN
    app_role := 'pronexia_dev_app';
  ELSE
    RAISE EXCEPTION 'Refusing experiment_runs permission migration on unapproved database';
  END IF;

  EXECUTE format(
    'REVOKE UPDATE, TRUNCATE, REFERENCES, TRIGGER ON TABLE public.experiment_runs FROM %I',
    app_role
  );
END $$;
