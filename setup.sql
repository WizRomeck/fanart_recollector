-- Setup script for Supabase Database
-- Run this in the SQL Editor of your Supabase dashboard to create the fanarts table.

CREATE TABLE IF NOT EXISTS fanarts (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
    discord_user TEXT NOT NULL,
    discord_user_id TEXT NOT NULL,
    image_url TEXT NOT NULL,
    author_name TEXT,
    instagram TEXT,
    twitter_x TEXT
);

-- (Optional) Enable Row Level Security (RLS) if you want to restrict direct API access.
-- By default, tables created in Supabase SQL editor have RLS enabled or disabled based on settings.
-- To allow public read access but restrict writes to the service_role (used by the Discord bot):
-- ALTER TABLE fanarts ENABLE ROW LEVEL SECURITY;
-- CREATE POLICY "Allow public read access" ON fanarts FOR SELECT USING (true);
