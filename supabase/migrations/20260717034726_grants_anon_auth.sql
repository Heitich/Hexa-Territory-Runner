-- Allow anon/authenticated to execute operations on public tables.
-- Row Level Security policies define what each role can actually see/modify.
GRANT USAGE ON SCHEMA public TO anon, authenticated;

-- Profiles: public read, own write
GRANT SELECT, UPDATE ON public.profiles TO anon, authenticated;

-- Characters
GRANT SELECT, INSERT, UPDATE ON public.characters TO authenticated;
GRANT SELECT ON public.characters TO anon;

-- Classes, items, achievements: public read
GRANT SELECT ON public.classes TO anon, authenticated;
GRANT SELECT ON public.items TO anon, authenticated;
GRANT SELECT ON public.achievements TO anon, authenticated;

-- Inventory
GRANT SELECT, INSERT, UPDATE, DELETE ON public.inventory TO authenticated;

-- Guilds / guild members
GRANT SELECT ON public.guilds TO anon, authenticated;
GRANT SELECT ON public.guild_members TO anon, authenticated;
GRANT INSERT, UPDATE, DELETE ON public.guilds TO authenticated;
GRANT INSERT, UPDATE, DELETE ON public.guild_members TO authenticated;

-- Hexagons: public read, owner can update
GRANT SELECT ON public.hexagons TO anon, authenticated;
GRANT INSERT, UPDATE ON public.hexagons TO authenticated;

-- Runs / run_points
GRANT SELECT, INSERT, UPDATE ON public.runs TO authenticated;
GRANT SELECT, INSERT ON public.run_points TO authenticated;

-- User achievements
GRANT SELECT ON public.user_achievements TO anon, authenticated;
GRANT INSERT ON public.user_achievements TO authenticated;

-- Goals
GRANT SELECT, INSERT, UPDATE, DELETE ON public.goals TO authenticated;
