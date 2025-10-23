# 🚀 FAQ Nodes Setup Instructions

## ⚠️ IMPORTANT: Database Setup Required

Before the application works, you need to create the `faq_nodes` table in Supabase.

### Step 1: Access Supabase SQL Editor

Go to: **https://supabase.com/dashboard/project/giqtinscofybhkrrevfm/editor**

### Step 2: Create the Table

Click on "SQL Editor" → "New Query" and paste the following SQL:

```sql
-- Create faq_nodes table for hierarchical FAQ structure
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

-- Create indexes for better performance
CREATE INDEX IF NOT EXISTS idx_faq_nodes_client_id ON faq_nodes(client_id);
CREATE INDEX IF NOT EXISTS idx_faq_nodes_parent_id ON faq_nodes(parent_id);
CREATE INDEX IF NOT EXISTS idx_faq_nodes_depth ON faq_nodes(depth);

-- Create function to automatically update updated_at timestamp
CREATE OR REPLACE FUNCTION update_updated_at_column()
RETURNS TRIGGER AS $$
BEGIN
    NEW.updated_at = now();
    RETURN NEW;
END;
$$ language 'plpgsql';

-- Create trigger to auto-update updated_at
DROP TRIGGER IF EXISTS update_faq_nodes_updated_at ON faq_nodes;
CREATE TRIGGER update_faq_nodes_updated_at 
    BEFORE UPDATE ON faq_nodes 
    FOR EACH ROW 
    EXECUTE FUNCTION update_updated_at_column();

-- Optional: Enable Row Level Security (uncomment if needed)
-- ALTER TABLE faq_nodes ENABLE ROW LEVEL SECURITY;

-- Optional: Create policy to allow all operations
-- CREATE POLICY "Allow all operations on faq_nodes" 
--   ON faq_nodes FOR ALL 
--   USING (true) 
--   WITH CHECK (true);
```

### Step 3: Run the Query

Click "Run" button or press `Ctrl+Enter` to execute the SQL.

### Step 4: Verify Table Creation

You should see: ✅ Success messages for each CREATE statement

### Step 5: Insert Sample Data (Optional)

To test, you can insert a sample FAQ node:

```sql
INSERT INTO faq_nodes (client_id, question, answer, depth)
VALUES (
  '00000000-0000-0000-0000-000000000001',
  'What is your refund policy?',
  'We offer a 30-day money-back guarantee on all purchases.',
  0
);
```

## 🎉 Done!

Once the table is created, the application will work automatically. 

The app will:
- ✅ Display hierarchical FAQ trees
- ✅ Support infinite branching
- ✅ Auto-save to Supabase
- ✅ Update in real-time
- ✅ Show visual indicators for QA testing

## 🔍 Troubleshooting

If you see errors:
1. Check that all SQL statements executed successfully
2. Verify the table exists: `SELECT * FROM faq_nodes LIMIT 1;`
3. Check Supabase credentials in `.env` file
4. Restart the Next.js server: `sudo supervisorctl restart nextjs`
