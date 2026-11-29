CREATE TABLE "experiment_runs" (
    "id" UUID NOT NULL,
    "save_request_id" UUID NOT NULL,
    "title" VARCHAR(120),
    "analysis_type" VARCHAR(20) NOT NULL,
    "model_version" VARCHAR(64) NOT NULL,
    "schema_version" INTEGER NOT NULL,
    "input_snapshot" JSONB NOT NULL,
    "result_snapshot" JSONB NOT NULL,
    "created_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "experiment_runs_pkey" PRIMARY KEY ("id"),
    CONSTRAINT "experiment_runs_analysis_type_check"
      CHECK ("analysis_type" IN ('ANALYSIS', 'COMPARISON', 'FEASIBILITY')),
    CONSTRAINT "experiment_runs_model_version_check"
      CHECK (length("model_version") > 0),
    CONSTRAINT "experiment_runs_schema_version_check"
      CHECK ("schema_version" > 0),
    CONSTRAINT "experiment_runs_title_check"
      CHECK ("title" IS NULL OR length(btrim("title")) BETWEEN 1 AND 120),
    CONSTRAINT "experiment_runs_input_snapshot_object_check"
      CHECK (jsonb_typeof("input_snapshot") = 'object'),
    CONSTRAINT "experiment_runs_result_snapshot_object_check"
      CHECK (jsonb_typeof("result_snapshot") = 'object')
);

CREATE UNIQUE INDEX "experiment_runs_save_request_id_key"
  ON "experiment_runs"("save_request_id");

CREATE INDEX "experiment_runs_created_at_id_idx"
  ON "experiment_runs"("created_at" DESC, "id" DESC);

DO $$
DECLARE
  app_role name;
BEGIN
  IF current_database() = 'pronexia_test' THEN
    app_role := 'pronexia_test_app';
  ELSIF current_database() = 'pronexia_dev' THEN
    app_role := 'pronexia_dev_app';
  ELSE
    RAISE EXCEPTION 'Refusing experiment_runs migration on unapproved database';
  END IF;

  EXECUTE format('GRANT USAGE ON SCHEMA public TO %I', app_role);
  EXECUTE format(
    'GRANT SELECT, INSERT, DELETE ON TABLE public.experiment_runs TO %I',
    app_role
  );
  EXECUTE format(
    'REVOKE UPDATE, TRUNCATE, REFERENCES, TRIGGER ON TABLE public.experiment_runs FROM %I',
    app_role
  );
END $$;
