import pkg from 'pg';
const { Pool } = pkg;
import dotenv from 'dotenv';

dotenv.config();

// Parse the Supabase database URL
const dbUrl = process.env.SUPABASE_DB_URL;
const dbPassword = process.env.SUPABASE_DB_PASSWORD;

console.log('Environment check:');
console.log('SUPABASE_DB_URL:', dbUrl ? 'Present' : 'Missing');
console.log('SUPABASE_DB_PASSWORD:', dbPassword ? 'Present' : 'Missing');

if (!dbUrl || !dbPassword) {
  console.error('❌ Missing database credentials');
  console.error('SUPABASE_DB_URL:', dbUrl ? 'Present' : 'Missing');
  console.error('SUPABASE_DB_PASSWORD:', dbPassword ? 'Present' : 'Missing');
  process.exit(1);
}

// Extract connection details from URL
const url = new URL(dbUrl);
const pool = new Pool({
  user: url.username,
  host: url.hostname,
  database: url.pathname.slice(1), // Remove leading slash
  password: dbPassword,
  port: parseInt(url.port),
  ssl: { rejectUnauthorized: false }
});

async function addFinalAnswerColumn() {
  try {
    console.log('🚀 Connecting to Supabase PostgreSQL...');
    
    // Test connection
    const client = await pool.connect();
    console.log('✅ Connected successfully!');
    
    // Check if column already exists
    console.log('🔍 Checking if is_final_answer column exists...');
    const checkResult = await client.query(`
      SELECT column_name 
      FROM information_schema.columns 
      WHERE table_name = 'faq_nodes' AND column_name = 'is_final_answer';
    `);
    
    if (checkResult.rows.length > 0) {
      console.log('✅ Column is_final_answer already exists!');
    } else {
      console.log('📝 Adding is_final_answer column...');
      
      // Add the column
      await client.query(`
        ALTER TABLE faq_nodes 
        ADD COLUMN is_final_answer boolean DEFAULT false;
      `);
      
      console.log('✅ Column added successfully!');
      
      // Add index for performance
      console.log('📝 Adding index for is_final_answer...');
      await client.query(`
        CREATE INDEX IF NOT EXISTS idx_faq_nodes_is_final_answer 
        ON faq_nodes(is_final_answer) 
        WHERE is_final_answer = true;
      `);
      
      console.log('✅ Index added successfully!');
    }
    
    // Test the column by selecting from the table
    console.log('🧪 Testing column access...');
    const testResult = await client.query(`
      SELECT id, question, is_final_answer 
      FROM faq_nodes 
      LIMIT 3;
    `);
    
    console.log('✅ Column is accessible!');
    console.log('Sample data:');
    testResult.rows.forEach(row => {
      console.log(`  - ${row.id}: ${row.question} (final: ${row.is_final_answer})`);
    });
    
    client.release();
    
  } catch (error) {
    console.error('❌ Error:', error.message);
  } finally {
    await pool.end();
  }
}

addFinalAnswerColumn();