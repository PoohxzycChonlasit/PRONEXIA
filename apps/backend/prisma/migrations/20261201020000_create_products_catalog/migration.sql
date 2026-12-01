BEGIN;

DO $$
DECLARE
  expected_migrator name;
  app_role name;
BEGIN
  IF current_database() = 'pronexia_test' THEN
    expected_migrator := 'pronexia_test_migrator';
    app_role := 'pronexia_test_app';
  ELSIF current_database() = 'pronexia_dev' THEN
    expected_migrator := 'pronexia_dev_migrator';
    app_role := 'pronexia_dev_app';
  ELSE
    RAISE EXCEPTION 'Refusing products catalog migration on unapproved database';
  END IF;

  IF current_user <> expected_migrator THEN
    RAISE EXCEPTION 'Refusing products catalog migration for unexpected role';
  END IF;

  CREATE TABLE public.products (
    id UUID NOT NULL,
    sku VARCHAR(64) NOT NULL,
    name VARCHAR(120) NOT NULL,
    category VARCHAR(80),
    unit_price_satang BIGINT NOT NULL,
    unit_cost_satang BIGINT,
    source VARCHAR(16) NOT NULL DEFAULT 'MANUAL',
    seed_key VARCHAR(100),
    revision INTEGER NOT NULL DEFAULT 1,
    created_at TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    archived_at TIMESTAMPTZ(3),
    CONSTRAINT products_pkey PRIMARY KEY (id),
    CONSTRAINT products_sku_check CHECK (sku ~ '^[A-Z0-9][A-Z0-9_-]{0,63}$'),
    CONSTRAINT products_name_check CHECK (length(btrim(name)) >= 1 AND length(name) <= 120),
    CONSTRAINT products_category_check CHECK (category IS NULL OR (length(btrim(category)) >= 1 AND length(category) <= 80)),
    CONSTRAINT products_unit_price_check CHECK (unit_price_satang >= 0 AND unit_price_satang <= 1000000000000),
    CONSTRAINT products_unit_cost_check CHECK (unit_cost_satang IS NULL OR (unit_cost_satang >= 0 AND unit_cost_satang <= 1000000000000)),
    CONSTRAINT products_source_check CHECK (source IN ('MANUAL', 'DEMO')),
    CONSTRAINT products_revision_check CHECK (revision > 0)
  );

  CREATE UNIQUE INDEX products_sku_key ON public.products (sku);
  CREATE UNIQUE INDEX products_seed_key_key ON public.products (seed_key) WHERE seed_key IS NOT NULL;
  CREATE INDEX products_archived_updated_id_idx ON public.products (archived_at, updated_at DESC, id DESC);
  CREATE INDEX products_name_idx ON public.products (name);

  EXECUTE format('REVOKE ALL ON TABLE public.products FROM PUBLIC, %I', app_role);
  EXECUTE format('GRANT SELECT, INSERT ON TABLE public.products TO %I', app_role);
  EXECUTE format(
    'GRANT UPDATE (name, category, unit_price_satang, unit_cost_satang, revision, updated_at, archived_at) ON TABLE public.products TO %I',
    app_role
  );
END $$;

COMMIT;
