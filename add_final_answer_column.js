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
    persistSession: false,
  },
});

async function addFinalAnswerColumn() {
  try {
    console.log('🚀 Adding is_final_answer column...');
    
    // Add the column using raw SQL
    const { data, error } = await supabase.rpc('exec_sql', { 
      sql_query: 'ALTER TABLE faq_nodes ADD COLUMN IF NOT EXISTS is_final_answer boolean DEFAULT false;' 
    }).catch(async () => {
      // If RPC doesn't work, we need to use a different approach
      console.log('⚠️  Direct SQL execution not available');
      console.log('📋 Please add the column manually in Supabase SQL Editor:');
      console.log('ALTER TABLE faq_nodes ADD COLUMN IF NOT EXISTS is_final_answer boolean DEFAULT false;');
      return { needsManual: true };
    });
    
    if (data?.needsManual) {
      return;
    }
    
    if (error) {
      console.error('❌ Error adding column:', error);
      return;
    }
    
    console.log('✅ Column added successfully!');
    
    // Test the column
    console.log('🧪 Testing column...');
    const { data: testData, error: testError } = await supabase
      .from('faq_nodes')
      .select('id, is_final_answer')
      .limit(1);
    
    if (testError) {
      console.error('❌ Column test failed:', testError.message);
    } else {
      console.log('✅ Column is accessible!');
      console.log('Sample data:', testData);
    }
    
  } catch (error) {
    console.error('❌ Unexpected error:', error);
  }
}

addFinalAnswerColumn();