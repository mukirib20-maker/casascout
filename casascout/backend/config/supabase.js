// backend/config/supabase.js
import { createClient } from '@supabase/supabase-js';

const supabaseUrl = 'https://bmnzuewzbuepihwcmmpo.supabase.co';
const supabaseKey = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6ImJtbnp1ZXd6YnVlcGlod2NtbXBvIiwicm9sZSI6InNlcnZpY2Vfcm9sZSIsImlhdCI6MTc1OTk4OTM5MSwiZXhwIjoyMDc1NTY1MzkxfQ.8nG_xuUZcPDB23gG8Kf6K5c6X6v6Q7V9Vj6K6x6x6x6';

export const supabase = createClient(supabaseUrl, supabaseKey);