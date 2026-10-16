-- FR-001/006: read-only catalog, no credentials, fixtures or PII.
BEGIN READ ONLY;
SELECT json_build_object(
 'columns', (SELECT json_agg(row_to_json(x)) FROM (
   SELECT c.relname AS table_name, c.relkind AS kind, a.attname AS column_name,
     format_type(a.atttypid,a.atttypmod) AS type, NOT a.attnotnull AS nullable,
     a.attidentity AS identity, (a.atthasdef OR a.attidentity<>'') AS has_default
   FROM pg_class c JOIN pg_namespace n ON n.oid=c.relnamespace JOIN pg_attribute a ON a.attrelid=c.oid
   WHERE n.nspname='public' AND c.relkind IN ('r','v') AND a.attnum>0 AND NOT a.attisdropped
   ORDER BY c.relname,a.attnum) x),
 'constraints', (SELECT json_agg(row_to_json(x)) FROM (
   SELECT t.relname AS table_name, c.conname AS name, c.contype AS kind,
     ARRAY(SELECT a.attname FROM unnest(c.conkey) WITH ORDINALITY k(num,ord)
       JOIN pg_attribute a ON a.attrelid=c.conrelid AND a.attnum=k.num ORDER BY k.ord) AS columns,
     f.relname AS ref_table,
     ARRAY(SELECT a.attname FROM unnest(c.confkey) WITH ORDINALITY k(num,ord)
       JOIN pg_attribute a ON a.attrelid=c.confrelid AND a.attnum=k.num ORDER BY k.ord) AS ref_columns,
     c.confdeltype AS delete_action, c.confupdtype AS update_action
   FROM pg_constraint c JOIN pg_class t ON t.oid=c.conrelid
   JOIN pg_namespace n ON n.oid=c.connamespace LEFT JOIN pg_class f ON f.oid=c.confrelid
   WHERE n.nspname='public' ORDER BY c.conname) x),
 'indexes', (SELECT json_agg(row_to_json(x)) FROM (
   SELECT t.relname AS table_name, i.relname AS name, p.indisunique AS unique,
     m.amname AS method, pg_get_expr(p.indpred,p.indrelid) AS predicate
   FROM pg_index p JOIN pg_class i ON i.oid=p.indexrelid JOIN pg_class t ON t.oid=p.indrelid
   JOIN pg_namespace n ON n.oid=t.relnamespace JOIN pg_am m ON m.oid=i.relam
   WHERE n.nspname='public' ORDER BY i.relname) x)
);
COMMIT;
