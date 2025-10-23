const { createClient } = require('@supabase/supabase-js');

const supabaseUrl = 'https://giqtinscofybhkrrevfm.supabase.co';
const serviceRoleKey = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6ImdpcXRpbnNjb2Z5YmhrcnJldmZtIiwicm9sZSI6InNlcnZpY2Vfcm9sZSIsImlhdCI6MTc2MTE5MTk5NywiZXhwIjoyMDc2NzY3OTk3fQ.dq95L3JgAmCF2FlLMeJFEBee2DC-2cUIesFgg-C2X08';

const supabase = createClient(supabaseUrl, serviceRoleKey);

async function createTable() {
  console.log('Creating FAQ table in Supabase...');
  
  const createTableSQL = `
-- Drop existing table if it exists
DROP TABLE IF EXISTS faqs;

-- Create FAQ table with proper schema
CREATE TABLE faqs (
  id TEXT PRIMARY KEY,
  question TEXT NOT NULL,
  answer TEXT NOT NULL,
  "parentId" TEXT,
  "order" INTEGER DEFAULT 0,
  "createdAt" TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  "updatedAt" TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Create index for parent-child relationships
CREATE INDEX idx_faqs_parent ON faqs("parentId");
CREATE INDEX idx_faqs_order ON faqs("order");

-- Enable Row Level Security
ALTER TABLE faqs ENABLE ROW LEVEL SECURITY;

-- Create policies for public access
CREATE POLICY "Allow public read" ON faqs FOR SELECT USING (true);
CREATE POLICY "Allow public insert" ON faqs FOR INSERT WITH CHECK (true);
CREATE POLICY "Allow public update" ON faqs FOR UPDATE USING (true);
CREATE POLICY "Allow public delete" ON faqs FOR DELETE USING (true);

-- Auto-update timestamp trigger function
CREATE OR REPLACE FUNCTION update_faq_timestamp()
RETURNS TRIGGER AS $$
BEGIN
  NEW."updatedAt" = NOW();
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

-- Create trigger for auto-updating timestamp
DROP TRIGGER IF EXISTS update_faqs_timestamp ON faqs;
CREATE TRIGGER update_faqs_timestamp
  BEFORE UPDATE ON faqs
  FOR EACH ROW
  EXECUTE FUNCTION update_faq_timestamp();
`;

  try {
    // Execute SQL using raw query
    const { data, error } = await supabase.rpc('exec_sql', { sql: createTableSQL });
    
    if (error) {
      console.log('RPC method not available, using alternative approach...');
      
      // Try to check if table exists by querying it
      const { error: testError } = await supabase.from('faqs').select('id').limit(1);
      
      if (testError) {
        console.log('\n⚠️  Table creation via API not available.');
        console.log('\n📋 Please run this SQL in your Supabase SQL Editor:');
        console.log('==========================================');
        console.log(createTableSQL);
        console.log('==========================================\n');
        process.exit(1);
      } else {
        console.log('✅ Table already exists!');
        process.exit(0);
      }
    } else {
      console.log('✅ Table created successfully!');
      process.exit(0);
    }
  } catch (err) {
    console.error('Error:', err.message);
    process.exit(1);
  }
}

createTable();
