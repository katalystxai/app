import { createClient } from '@supabase/supabase-js';
import dotenv from 'dotenv';

dotenv.config();

const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
const supabaseServiceKey = process.env.SUPABASE_SERVICE_ROLE_KEY;

if (!supabaseUrl || !supabaseServiceKey) {
  console.error('❌ Missing Supabase credentials');
  process.exit(1);
}

const supabase = createClient(supabaseUrl, supabaseServiceKey, {
  auth: {
    autoRefreshToken: false,
    persistSession: false
  }
});

async function setupTable() {
  console.log('🚀 Setting up faq_nodes table...\n');
  
  // SQL to create the table
  const createTableSQL = `
    -- Drop existing table if needed (comment out if you want to keep data)
    -- DROP TABLE IF EXISTS faq_nodes CASCADE;
    
    -- Create faq_nodes table
    CREATE TABLE IF NOT EXISTS faq_nodes (
      id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
      client_id uuid NOT NULL,
      question text NOT NULL,
      answer text,
      parent_id uuid REFERENCES faq_nodes(id) ON DELETE CASCADE,
      depth integer NOT NULL DEFAULT 0,
      tags text[],
      metadata jsonb DEFAULT '{}'::jsonb,
      created_at timestamptz DEFAULT now(),
      updated_at timestamptz DEFAULT now()
    );

    -- Create indexes
    CREATE INDEX IF NOT EXISTS idx_faq_nodes_client_id ON faq_nodes(client_id);
    CREATE INDEX IF NOT EXISTS idx_faq_nodes_parent_id ON faq_nodes(parent_id);
    CREATE INDEX IF NOT EXISTS idx_faq_nodes_depth ON faq_nodes(depth);

    -- Create update trigger function
    CREATE OR REPLACE FUNCTION update_updated_at_column()
    RETURNS TRIGGER AS $$
    BEGIN
        NEW.updated_at = now();
        RETURN NEW;
    END;
    $$ language 'plpgsql';

    -- Create trigger
    DROP TRIGGER IF EXISTS update_faq_nodes_updated_at ON faq_nodes;
    CREATE TRIGGER update_faq_nodes_updated_at 
        BEFORE UPDATE ON faq_nodes 
        FOR EACH ROW 
        EXECUTE FUNCTION update_updated_at_column();
  `;

  console.log('📋 Please run the following SQL in your Supabase SQL Editor:\n');
  console.log('═'.repeat(80));
  console.log(createTableSQL);
  console.log('═'.repeat(80));
  console.log('\n📍 Dashboard URL: https://supabase.com/dashboard/project/giqtinscofybhkrrevfm/editor\n');
  
  // Try to check if table exists
  console.log('🔍 Checking if table exists...');
  const { data, error } = await supabase
    .from('faq_nodes')
    .select('count')
    .limit(1);
  
  if (error) {
    if (error.message.includes('does not exist') || error.code === '42P01') {
      console.log('❌ Table does not exist yet. Please create it using the SQL above.\n');
      
      // Optionally try to insert a test record to trigger table creation
      console.log('💡 Attempting alternative creation method...');
      
      try {
        // This won't work but will show us the exact error
        const { error: insertError } = await supabase
          .from('faq_nodes')
          .insert({
            client_id: '00000000-0000-0000-0000-000000000000',
            question: 'Test',
            answer: 'Test',
            depth: 0
          });
        
        if (insertError) {
          console.log('⚠️  As expected, table needs manual creation.');
          console.log('   Error:', insertError.message);
        }
      } catch (e) {
        console.log('⚠️  Please create the table manually using Supabase dashboard.');
      }
      
    } else {
      console.error('❌ Error:', error.message);
    }
  } else {
    console.log('✅ Table faq_nodes exists and is accessible!');
    console.log(`📊 Current record count: ${data?.length || 0}`);
  }
}

setupTable().catch(console.error);
