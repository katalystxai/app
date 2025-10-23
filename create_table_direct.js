import { createClient } from '@supabase/supabase-js';
import dotenv from 'dotenv';

dotenv.config();

const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
const supabaseServiceKey = process.env.SUPABASE_SERVICE_ROLE_KEY;

const supabase = createClient(supabaseUrl, supabaseServiceKey);

async function createTable() {
  console.log('🚀 Creating faq_nodes table...');
  
  // First, let's check if table exists
  const { data: existing, error: checkError } = await supabase
    .from('faq_nodes')
    .select('id')
    .limit(1);
  
  if (!checkError) {
    console.log('✅ Table faq_nodes already exists!');
    
    // Show current structure
    const { data: nodes, error } = await supabase
      .from('faq_nodes')
      .select('*')
      .limit(5);
    
    console.log('\n📊 Current nodes:', nodes?.length || 0);
    if (nodes && nodes.length > 0) {
      console.log('Sample:', JSON.stringify(nodes[0], null, 2));
    }
    
    return;
  }
  
  if (checkError && !checkError.message.includes('does not exist')) {
    console.error('❌ Error checking table:', checkError);
    return;
  }
  
  console.log('\n⚠️  Table does not exist yet.');
  console.log('\n📋 Please create the table manually in Supabase SQL Editor:');
  console.log('\n1. Go to: https://supabase.com/dashboard/project/giqtinscofybhkrrevfm/editor');
  console.log('2. Click on "SQL Editor"');
  console.log('3. Create new query and paste the contents of supabase_migration.sql');
  console.log('4. Run the query');
  console.log('\n📄 SQL file location: /app/supabase_migration.sql');
}

createTable();
