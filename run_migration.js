import { createClient } from '@supabase/supabase-js';
import { readFileSync } from 'fs';
import { fileURLToPath } from 'url';
import { dirname, join } from 'path';

const __filename = fileURLToPath(import.meta.url);
const __dirname = dirname(__filename);

// Load environment variables
import dotenv from 'dotenv';
dotenv.config();

const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
const supabaseServiceKey = process.env.SUPABASE_SERVICE_ROLE_KEY;

if (!supabaseUrl || !supabaseServiceKey) {
  console.error('❌ Missing Supabase credentials');
  console.error('SUPABASE_URL:', supabaseUrl);
  console.error('SUPABASE_SERVICE_KEY:', supabaseServiceKey ? 'Present' : 'Missing');
  process.exit(1);
}

const supabase = createClient(supabaseUrl, supabaseServiceKey, {
  auth: {
    persistSession: false,
  },
});

async function runMigration() {
  try {
    console.log('🚀 Starting migration...');
    
    // Read SQL file
    const sqlPath = join(__dirname, 'supabase_migration.sql');
    const sql = readFileSync(sqlPath, 'utf8');
    
    console.log('📝 Executing SQL migration...');
    
    // Execute SQL using Supabase's raw query capability
    // Note: We need to use the PostgreSQL connection for raw SQL
    const { data, error } = await supabase.rpc('exec_sql', { sql_query: sql }).catch(async () => {
      // If RPC doesn't exist, we'll try creating the table directly
      console.log('⚠️  RPC not available, using direct table creation...');
      
      // Create table using Supabase client
      const { error: createError } = await supabase.from('faq_nodes').select('*').limit(1);
      
      if (createError && createError.message.includes('does not exist')) {
        console.log('✅ Table needs to be created manually via Supabase SQL Editor');
        console.log('\n📋 Please run the SQL in supabase_migration.sql file manually in Supabase SQL Editor');
        console.log('\nSQL File Location:', sqlPath);
        return { needsManual: true };
      }
      
      return { error: createError };
    });
    
    if (error) {
      console.error('❌ Migration error:', error);
      return;
    }
    
    if (data?.needsManual) {
      return;
    }
    
    console.log('✅ Migration completed successfully!');
    
    // Test the table
    console.log('\n🧪 Testing faq_nodes table...');
    const { data: testData, error: testError } = await supabase
      .from('faq_nodes')
      .select('*')
      .limit(1);
    
    if (testError) {
      console.error('❌ Table test failed:', testError.message);
    } else {
      console.log('✅ Table is accessible and ready!');
    }
    
  } catch (error) {
    console.error('❌ Unexpected error:', error);
  }
}

runMigration();
