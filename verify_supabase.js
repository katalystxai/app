// Quick verification script to test Supabase connection
require('dotenv').config();
const { createClient } = require('@supabase/supabase-js');

async function verifyConnection() {
  console.log('🔍 Verifying Supabase Configuration...\n');
  
  // Test 1: Environment Variables
  console.log('✅ Step 1: Checking Environment Variables');
  console.log('   SUPABASE_URL:', process.env.NEXT_PUBLIC_SUPABASE_URL ? '✓ Set' : '✗ Missing');
  console.log('   ANON_KEY:', process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY ? '✓ Set' : '✗ Missing');
  console.log('   SERVICE_ROLE_KEY:', process.env.SUPABASE_SERVICE_ROLE_KEY ? '✓ Set' : '✗ Missing');
  console.log('   DB_URL:', process.env.SUPABASE_DB_URL ? '✓ Set' : '✗ Missing');
  console.log('   DB_PASSWORD:', process.env.SUPABASE_DB_PASSWORD ? '✓ Set' : '✗ Missing');
  console.log('');
  
  // Test 2: Anon Key Client
  console.log('✅ Step 2: Testing Anon Key Client Connection');
  try {
    const anonClient = createClient(
      process.env.NEXT_PUBLIC_SUPABASE_URL,
      process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY
    );
    
    const { data, error } = await anonClient.from('faqs').select('id').limit(1);
    
    if (error) {
      console.log('   Status: ⚠️  Connected but query failed');
      console.log('   Error:', error.message);
    } else {
      console.log('   Status: ✓ Successfully connected and queried');
      console.log('   Result:', data ? `Found ${data.length} record(s)` : 'No records yet');
    }
  } catch (err) {
    console.log('   Status: ✗ Connection failed');
    console.log('   Error:', err.message);
  }
  console.log('');
  
  // Test 3: Service Role Key Client
  console.log('✅ Step 3: Testing Service Role Key Client Connection');
  try {
    const serviceClient = createClient(
      process.env.NEXT_PUBLIC_SUPABASE_URL,
      process.env.SUPABASE_SERVICE_ROLE_KEY
    );
    
    const { data, error } = await serviceClient.from('faqs').select('id').limit(1);
    
    if (error) {
      console.log('   Status: ⚠️  Connected but query failed');
      console.log('   Error:', error.message);
    } else {
      console.log('   Status: ✓ Successfully connected and queried');
      console.log('   Result:', data ? `Found ${data.length} record(s)` : 'No records yet');
    }
  } catch (err) {
    console.log('   Status: ✗ Connection failed');
    console.log('   Error:', err.message);
  }
  console.log('');
  
  console.log('🎉 Verification Complete!');
}

verifyConnection().catch(console.error);
