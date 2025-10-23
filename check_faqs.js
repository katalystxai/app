require('dotenv').config();
const { createClient } = require('@supabase/supabase-js');

async function checkFAQs() {
  const supabase = createClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY
  );
  
  const { data: faqs, error } = await supabase
    .from('faqs')
    .select('*')
    .order('order', { ascending: true });
  
  if (error) {
    console.log('Error:', error);
    return;
  }
  
  console.log('All FAQs in database:\n');
  faqs.forEach(faq => {
    console.log(`ID: ${faq.id}`);
    console.log(`Question: ${faq.question}`);
    console.log(`Parent ID: ${faq.parentId || 'null (top-level)'}`);
    console.log('---');
  });
  
  // Check for parent-child relationships
  console.log('\nParent-Child Relationships:');
  const parents = faqs.filter(f => f.parentId === null);
  parents.forEach(parent => {
    const children = faqs.filter(f => f.parentId === parent.id);
    console.log(`\n"${parent.question}" has ${children.length} child(ren)`);
    children.forEach(child => {
      console.log(`  - ${child.question}`);
    });
  });
}

checkFAQs().catch(console.error);
