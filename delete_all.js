require('dotenv').config();
const { createClient } = require('@supabase/supabase-js');

async function deleteAllFAQs() {
  const supabase = createClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY
  );
  
  // Get all FAQs
  const { data: faqs } = await supabase
    .from('faqs')
    .select('*')
    .order('order', { ascending: true });
  
  console.log(`Found ${faqs.length} FAQs to delete\n`);
  
  // Delete in reverse order (children first)
  const sorted = [...faqs].sort((a, b) => {
    // Count depth
    const depthA = faqs.filter(f => f.parentId === a.id).length;
    const depthB = faqs.filter(f => f.parentId === b.id).length;
    return depthB - depthA; // Children first
  });
  
  for (const faq of sorted) {
    console.log(`Deleting: ${faq.question}`);
    const { error } = await supabase
      .from('faqs')
      .delete()
      .eq('id', faq.id);
    
    if (error) {
      console.log(`  ❌ Error: ${error.message}`);
    } else {
      console.log(`  ✅ Deleted`);
    }
  }
  
  console.log('\n✅ All FAQs deleted!');
}

deleteAllFAQs().catch(console.error);
