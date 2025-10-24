import { supabase } from './lib/supabase.js';

async function addColumn() {
  try {
    console.log('🚀 Attempting to add is_final_answer column...');
    
    // First, test if we can query the table
    const { data: testData, error: testError } = await supabase
      .from('faq_nodes')
      .select('id')
      .limit(1);
    
    if (testError) {
      console.log('❌ Cannot connect to faq_nodes table:', testError.message);
      console.log('\n📋 Please run this SQL in your Supabase SQL Editor:');
      console.log('ALTER TABLE faq_nodes ADD COLUMN IF NOT EXISTS is_final_answer boolean DEFAULT false;');
      console.log('CREATE INDEX IF NOT EXISTS idx_faq_nodes_is_final_answer ON faq_nodes(is_final_answer) WHERE is_final_answer = true;');
      return;
    }
    
    console.log('✅ Connection successful');
    console.log('\n📋 Please run this SQL in your Supabase SQL Editor:');
    console.log('-----------------------------------------------');
    console.log('ALTER TABLE faq_nodes ADD COLUMN IF NOT EXISTS is_final_answer boolean DEFAULT false;');
    console.log('CREATE INDEX IF NOT EXISTS idx_faq_nodes_is_final_answer ON faq_nodes(is_final_answer) WHERE is_final_answer = true;');
    console.log('-----------------------------------------------');
    
  } catch (error) {
    console.error('❌ Error:', error.message);
  }
}

addColumn();
