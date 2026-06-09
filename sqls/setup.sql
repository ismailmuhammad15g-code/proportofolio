-- Create admin_settings table
CREATE TABLE IF NOT EXISTS admin_settings (
  id SERIAL PRIMARY KEY,
  password_hash TEXT NOT NULL,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT TIMEZONE('utc'::text, NOW()) NOT NULL
);

-- Create blogs table
CREATE TABLE IF NOT EXISTS blogs (
  id TEXT PRIMARY KEY, -- acts as slug
  title TEXT NOT NULL,
  description TEXT NOT NULL,
  date DATE NOT NULL,
  tags JSONB NOT NULL,
  cover_image TEXT,
  reading_time INTEGER NOT NULL,
  featured BOOLEAN DEFAULT false NOT NULL,
  github_file_path TEXT NOT NULL,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT TIMEZONE('utc'::text, NOW()) NOT NULL
);

-- Create projects table
CREATE TABLE IF NOT EXISTS projects (
  id TEXT PRIMARY KEY, -- slug
  company_name TEXT NOT NULL,
  type TEXT NOT NULL,
  category JSONB NOT NULL,
  short_description TEXT NOT NULL,
  website_link TEXT,
  github_link TEXT,
  tech_stack JSONB NOT NULL,
  start_date DATE NOT NULL,
  end_date DATE NOT NULL,
  company_logo_img TEXT NOT NULL,
  pages_info JSONB NOT NULL,
  github_file_path TEXT NOT NULL,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT TIMEZONE('utc'::text, NOW()) NOT NULL
);
