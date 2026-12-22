SET @has_update_at = (
    SELECT COUNT(*)
    FROM information_schema.columns
    WHERE table_schema = DATABASE()
      AND table_name = 'certificates'
      AND column_name = 'update_at'
);

SET @has_updated_at = (
    SELECT COUNT(*)
    FROM information_schema.columns
    WHERE table_schema = DATABASE()
      AND table_name = 'certificates'
      AND column_name = 'updated_at'
);

SET @migration_sql = IF(
    @has_update_at = 1 AND @has_updated_at = 0,
    'ALTER TABLE certificates CHANGE COLUMN update_at updated_at DATETIME',
    IF(
        @has_update_at = 0 AND @has_updated_at = 1,
        'SELECT 1',
        'ALTER TABLE certificates CHANGE COLUMN update_at updated_at DATETIME'
    )
);

PREPARE migration_statement FROM @migration_sql;
EXECUTE migration_statement;
DEALLOCATE PREPARE migration_statement;
