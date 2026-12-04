-- PackCheck AI: harden profile role permissions.
-- The role column is intentionally not writable by authenticated users.
-- New profiles receive the database default role ('officer').
revoke update on table public.profiles from authenticated;
grant update (name, email) on table public.profiles to authenticated;
revoke insert on table public.profiles from authenticated;
grant insert (id, name, email) on table public.profiles to authenticated;

-- This helper is only for trusted database administration.
revoke execute on function public.rls_auto_enable() from public, anon, authenticated;
