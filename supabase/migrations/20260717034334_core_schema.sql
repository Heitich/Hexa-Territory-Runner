-- Enable required extensions
CREATE EXTENSION IF NOT EXISTS "uuid-ossp";
CREATE EXTENSION IF NOT EXISTS "pgcrypto";

-- Profiles: one per Supabase Auth user
CREATE TABLE IF NOT EXISTS public.profiles (
  id uuid PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  username text UNIQUE NOT NULL,
  display_name text,
  bio text,
  avatar_url text,
  total_distance_km numeric(10,2) DEFAULT 0,
  total_runs integer DEFAULT 0,
  total_time_seconds integer DEFAULT 0,
  level integer DEFAULT 1,
  xp integer DEFAULT 0,
  rank text DEFAULT 'Iniciante',
  hexagons_captured integer DEFAULT 0,
  hexagons_owned integer DEFAULT 0,
  coins integer DEFAULT 0,
  premium_until timestamptz,
  created_at timestamptz DEFAULT now(),
  updated_at timestamptz DEFAULT now()
);

ALTER TABLE public.profiles ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Profiles are viewable by everyone"
  ON public.profiles FOR SELECT
  USING (true);

CREATE POLICY "Users can update own profile"
  ON public.profiles FOR UPDATE
  USING (auth.uid() = id);

-- Classes
CREATE TABLE IF NOT EXISTS public.classes (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  slug text UNIQUE NOT NULL,
  name text NOT NULL,
  description text,
  attributes jsonb DEFAULT '{}',
  created_at timestamptz DEFAULT now()
);

ALTER TABLE public.classes ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Classes are viewable by everyone"
  ON public.classes FOR SELECT USING (true);

-- Characters
CREATE TABLE IF NOT EXISTS public.characters (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  profile_id uuid UNIQUE NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  class_id uuid REFERENCES public.classes(id),
  hp integer DEFAULT 100,
  max_hp integer DEFAULT 100,
  energy integer DEFAULT 100,
  max_energy integer DEFAULT 100,
  appearance jsonb DEFAULT '{}',
  outfit text,
  skin text,
  title text,
  pet text,
  reputation integer DEFAULT 0,
  created_at timestamptz DEFAULT now(),
  updated_at timestamptz DEFAULT now()
);

ALTER TABLE public.characters ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Characters are viewable by everyone"
  ON public.characters FOR SELECT USING (true);
CREATE POLICY "Users can manage own character"
  ON public.characters FOR ALL USING (auth.uid() = profile_id);

-- Items
CREATE TABLE IF NOT EXISTS public.items (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  name text NOT NULL,
  slug text UNIQUE NOT NULL,
  description text,
  type text NOT NULL, -- weapon, armor, consumable, resource, cosmetic
  rarity text DEFAULT 'common',
  stats jsonb DEFAULT '{}',
  effects jsonb DEFAULT '{}',
  equip_slot text,
  price integer DEFAULT 0,
  premium_only boolean DEFAULT false,
  stackable boolean DEFAULT true,
  max_stack integer DEFAULT 1,
  icon_url text,
  created_at timestamptz DEFAULT now()
);

ALTER TABLE public.items ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Items are viewable by everyone"
  ON public.items FOR SELECT USING (true);

-- Inventory
CREATE TABLE IF NOT EXISTS public.inventory (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  profile_id uuid NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  item_id uuid NOT NULL REFERENCES public.items(id) ON DELETE CASCADE,
  quantity integer DEFAULT 1,
  equipped boolean DEFAULT false,
  acquired_at timestamptz DEFAULT now(),
  UNIQUE (profile_id, item_id, equipped)
);

ALTER TABLE public.inventory ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Users can view own inventory"
  ON public.inventory FOR SELECT USING (auth.uid() = profile_id);
CREATE POLICY "Users can manage own inventory"
  ON public.inventory FOR ALL USING (auth.uid() = profile_id);

-- Guilds
CREATE TABLE IF NOT EXISTS public.guilds (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  name text UNIQUE NOT NULL,
  tag text UNIQUE NOT NULL,
  description text,
  leader_id uuid REFERENCES public.profiles(id),
  bank_coins integer DEFAULT 0,
  territory_count integer DEFAULT 0,
  emblem_url text,
  created_at timestamptz DEFAULT now(),
  updated_at timestamptz DEFAULT now()
);

ALTER TABLE public.guilds ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Guilds are viewable by everyone"
  ON public.guilds FOR SELECT USING (true);
CREATE POLICY "Guild leader can update guild"
  ON public.guilds FOR UPDATE USING (auth.uid() = leader_id);

-- Guild members
CREATE TABLE IF NOT EXISTS public.guild_members (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  guild_id uuid NOT NULL REFERENCES public.guilds(id) ON DELETE CASCADE,
  profile_id uuid NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  role text DEFAULT 'member',
  joined_at timestamptz DEFAULT now(),
  UNIQUE (guild_id, profile_id)
);

ALTER TABLE public.guild_members ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Guild members are viewable by everyone"
  ON public.guild_members FOR SELECT USING (true);
CREATE POLICY "Users can manage own memberships"
  ON public.guild_members FOR ALL USING (auth.uid() = profile_id);

-- Hexagons (H3 cells)
CREATE TABLE IF NOT EXISTS public.hexagons (
  h3_index text PRIMARY KEY,
  owner_id uuid REFERENCES public.profiles(id) ON DELETE SET NULL,
  guild_id uuid REFERENCES public.guilds(id) ON DELETE SET NULL,
  level integer DEFAULT 1,
  xp integer DEFAULT 0,
  defense integer DEFAULT 0,
  economy jsonb DEFAULT '{}',
  resources jsonb DEFAULT '{}',
  events jsonb DEFAULT '[]',
  last_visited_at timestamptz,
  captured_at timestamptz DEFAULT now(),
  updated_at timestamptz DEFAULT now()
);

ALTER TABLE public.hexagons ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Hexagons are viewable by everyone"
  ON public.hexagons FOR SELECT USING (true);
CREATE POLICY "Owners can update own hexagons"
  ON public.hexagons FOR UPDATE USING (auth.uid() = owner_id);

-- Runs
CREATE TABLE IF NOT EXISTS public.runs (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  profile_id uuid NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  status text DEFAULT 'active', -- active, paused, completed
  started_at timestamptz DEFAULT now(),
  ended_at timestamptz,
  distance_km numeric(10,2) DEFAULT 0,
  duration_seconds integer DEFAULT 0,
  route_points jsonb DEFAULT '[]',
  hexagons_captured integer DEFAULT 0,
  weather jsonb DEFAULT '{}',
  created_at timestamptz DEFAULT now()
);

ALTER TABLE public.runs ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Runs are viewable by owner"
  ON public.runs FOR SELECT USING (auth.uid() = profile_id);
CREATE POLICY "Users can manage own runs"
  ON public.runs FOR ALL USING (auth.uid() = profile_id);

-- Run points (optional detailed GPS log)
CREATE TABLE IF NOT EXISTS public.run_points (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  run_id uuid NOT NULL REFERENCES public.runs(id) ON DELETE CASCADE,
  lat numeric(10,7) NOT NULL,
  lng numeric(10,7) NOT NULL,
  h3_index text,
  altitude numeric(10,2),
  recorded_at timestamptz DEFAULT now()
);

ALTER TABLE public.run_points ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Run points viewable by run owner"
  ON public.run_points FOR SELECT
  USING (EXISTS (SELECT 1 FROM public.runs WHERE runs.id = run_id AND runs.profile_id = auth.uid()));
CREATE POLICY "Users can manage run points of own runs"
  ON public.run_points FOR ALL
  USING (EXISTS (SELECT 1 FROM public.runs WHERE runs.id = run_id AND runs.profile_id = auth.uid()));

-- Achievements
CREATE TABLE IF NOT EXISTS public.achievements (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  slug text UNIQUE NOT NULL,
  name text NOT NULL,
  description text,
  icon text,
  requirement jsonb DEFAULT '{}',
  created_at timestamptz DEFAULT now()
);

ALTER TABLE public.achievements ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Achievements are viewable by everyone"
  ON public.achievements FOR SELECT USING (true);

-- User achievements
CREATE TABLE IF NOT EXISTS public.user_achievements (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  profile_id uuid NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  achievement_id uuid NOT NULL REFERENCES public.achievements(id) ON DELETE CASCADE,
  unlocked_at timestamptz DEFAULT now(),
  UNIQUE (profile_id, achievement_id)
);

ALTER TABLE public.user_achievements ENABLE ROW LEVEL SECURITY;
CREATE POLICY "User achievements viewable by everyone"
  ON public.user_achievements FOR SELECT USING (true);
CREATE POLICY "Users can manage own achievements"
  ON public.user_achievements FOR ALL USING (auth.uid() = profile_id);

-- Goals
CREATE TABLE IF NOT EXISTS public.goals (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  profile_id uuid NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  type text NOT NULL, -- distance, runs, time, hexagons, streak
  period text NOT NULL, -- daily, weekly, monthly, custom
  target numeric(10,2) NOT NULL,
  current numeric(10,2) DEFAULT 0,
  start_at timestamptz,
  end_at timestamptz,
  completed boolean DEFAULT false,
  created_at timestamptz DEFAULT now()
);

ALTER TABLE public.goals ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Goals viewable by owner"
  ON public.goals FOR SELECT USING (auth.uid() = profile_id);
CREATE POLICY "Users can manage own goals"
  ON public.goals FOR ALL USING (auth.uid() = profile_id);

-- Seeding a few classes
INSERT INTO public.classes (slug, name, description, attributes)
VALUES
  ('explorer', 'Explorador', 'Alta velocidade e visibilidade de território.', '{"speed": 1.2, "vision": 1.5, "defense": 0.8}'),
  ('conqueror', 'Conquistador', 'Domina hexágonos com mais eficiência.', '{"strength": 1.3, "speed": 1.0, "defense": 1.1}'),
  ('guardian', 'Guardião', 'Defesa superior e controle de território.', '{"defense": 1.4, "speed": 0.9, "strength": 1.0}'),
  ('merchant', 'Mercador', 'Bônus em economia e comércio.', '{"trade": 1.4, "speed": 1.0, "strength": 0.8}'),
  ('hunter', 'Caçador', 'Especialista em recursos e loot.', '{"gathering": 1.4, "speed": 1.1, "defense": 0.9}')
ON CONFLICT (slug) DO NOTHING;
