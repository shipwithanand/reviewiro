# Supabase

SQL migrations live in `migrations/`. Every table gets row-level security:
the browser reads only its own organization's rows, and all writes go through
server routes.
