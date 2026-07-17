-- Grant the Supabase service_role full access to public tables for seeding/Edge Functions.
-- RLS still applies; service_role bypasses RLS by default.
GRANT ALL ON ALL TABLES IN SCHEMA public TO service_role;
GRANT ALL ON ALL SEQUENCES IN SCHEMA public TO service_role;
GRANT ALL ON ALL ROUTINES IN SCHEMA public TO service_role;
