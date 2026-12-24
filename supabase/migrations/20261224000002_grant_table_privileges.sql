-- Grant table-level CRUD privileges to authenticated users.
-- Row Level Security (RLS) policies strictly enforce (select auth.uid()) = user_id.
-- No privileges are granted to anon.

grant usage on schema public to authenticated;
grant select, insert, update, delete on table public.saved_prompts to authenticated;
grant select, insert, update, delete on table public.user_settings to authenticated;
