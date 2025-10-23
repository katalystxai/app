require('dotenv').config();
const { createClient } = require('@supabase/supabase-js');

async function testDelete() {
  console.log('Testing DELETE functionality...\n');
  
  // Create Supabase client with anon key
  const supabase = createClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY
  );
  
  // First, create a test FAQ
  console.log('1. Creating a test FAQ...');
  const testFaq = {
    id: 'test-delete-' + Date.now(),
    question: 'Test Delete Question',
    answer: 'Test Delete Answer',
    parentId: null,
    order: 999,
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString()
  };
  
  const { data: insertData, error: insertError } = await supabase
    .from('faqs')
    .insert([testFaq])
    .select()
    .single();
  
  if (insertError) {
    console.log('❌ Insert failed:', insertError.message);
    console.log('Error details:', insertError);
    return;
  }
  
  console.log('✅ FAQ created:', insertData.id);
  
  // Try to delete it
  console.log('\n2. Attempting to delete...');
  const { error: deleteError } = await supabase
    .from('faqs')
    .delete()
    .eq('id', insertData.id);
  
  if (deleteError) {
    console.log('❌ Delete failed:', deleteError.message);
    console.log('Error code:', deleteError.code);
    console.log('Error details:', deleteError);
    
    // Check if it's a permission issue
    if (deleteError.code === '42501' || deleteError.message.includes('permission')) {
      console.log('\n⚠️  ISSUE FOUND: Row Level Security (RLS) is blocking deletes!');
      console.log('Solution: Need to enable RLS policies in Supabase or use service role key');
    }
  } else {
    console.log('✅ Delete successful!');
  }
  
  // Verify deletion
  console.log('\n3. Verifying deletion...');
  const { data: checkData } = await supabase
    .from('faqs')
    .select('id')
    .eq('id', insertData.id)
    .maybeSingle();
  
  if (checkData) {
    console.log('❌ FAQ still exists - delete did not work');
  } else {
    console.log('✅ FAQ successfully removed from database');
  }
}

testDelete().catch(console.error);
