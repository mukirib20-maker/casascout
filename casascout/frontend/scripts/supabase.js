// Initialize Supabase
const SUPABASE_URL = 'https://bmnzuewzbuepihwcmmpo.supabase.co';
const SUPABASE_ANON_KEY = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6ImJtbnp1ZXd6YnVlcGlod2NtbXBvIiwicm9sZSI6ImFub24iLCJpYXQiOjE3NTk5ODkzOTEsImV4cCI6MjA3NTU2NTM5MX0.OGdnbzekrO4Ny0R1g8gXKAE5K62JoSuOjZI0w0xedz0';

// Create Supabase client
const supabase = window.supabase.createClient(SUPABASE_URL, SUPABASE_ANON_KEY);

export { supabase };