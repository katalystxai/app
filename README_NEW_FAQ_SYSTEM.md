# 🌳 Hierarchical FAQ System - Complete Revamp

## 📋 Overview

This is a **complete revamp** of the FAQ system to support infinite hierarchical branching for chatbot and Pinecone vector database integration.

### ✨ Key Features

- ✅ **Infinite Branching**: Main questions can have subquestions, subquestions can have sub-subquestions, and so on
- ✅ **Visual Hierarchy**: Clear visual indicators with color-coded borders and icons
- ✅ **Real-time Sync**: Uses Supabase realtime subscriptions for live updates
- ✅ **QA-Friendly**: Visual indicators for testers to validate data integrity
- ✅ **Tree Structure**: Collapsible/expandable tree view with depth indicators
- ✅ **Cascade Delete**: Deleting a parent automatically removes all children
- ✅ **Tags & Metadata**: Support for categorization and additional data
- ✅ **Pinecone Ready**: Schema designed for easy vector database sync

---

## 🚀 CRITICAL: Database Setup Required

**The application will NOT work until you create the `faq_nodes` table in Supabase.**

### Step 1: Access Supabase Dashboard

Go to: **https://supabase.com/dashboard/project/giqtinscofybhkrrevfm/editor**

### Step 2: Open SQL Editor

1. Click **"SQL Editor"** in the left sidebar
2. Click **"New Query"** button

### Step 3: Run This SQL

Copy and paste the following SQL, then click **"Run"** (or press `Ctrl+Enter`):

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
```

### Step 4: Insert Sample Data (Optional)

After table creation, insert some sample data to test:

```sql
-- Insert a main question
INSERT INTO faq_nodes (client_id, question, answer, depth)
VALUES (
  '00000000-0000-0000-0000-000000000001',
  'What is your refund policy?',
  'We offer a 30-day money-back guarantee on all purchases.',
  0
) RETURNING id;

-- Copy the returned ID and use it as parent_id for subquestion
-- Replace <PARENT_ID_HERE> with the actual ID
INSERT INTO faq_nodes (client_id, question, answer, parent_id, depth)
VALUES (
  '00000000-0000-0000-0000-000000000001',
  'How do I request a refund?',
  'Email support@example.com with your order number.',
  '<PARENT_ID_HERE>',
  1
);
```

### Step 5: Verify Table

Run this to verify the table was created:

```sql
SELECT * FROM faq_nodes;
```

You should see your sample data!

---

## 🏗️ Database Schema

### Table: `faq_nodes`

| Column       | Type         | Description                                                      |
|--------------|--------------|------------------------------------------------------------------|
| `id`         | `uuid`       | Unique identifier (auto-generated)                               |
| `client_id`  | `uuid`       | Identifier for which client/tenant this FAQ belongs to           |
| `question`   | `text`       | The question text (required)                                     |
| `answer`     | `text`       | The answer/response content (optional)                           |
| `parent_id`  | `uuid`       | Link to parent node (NULL for main questions)                    |
| `depth`      | `integer`    | Hierarchy depth (0 for root, increments for each child level)    |
| `tags`       | `text[]`     | Array of tags for categorization                                 |
| `metadata`   | `jsonb`      | Additional flexible data (category, author, etc.)                |
| `created_at` | `timestamptz`| Creation timestamp                                               |
| `updated_at` | `timestamptz`| Last modification timestamp (auto-updated)                       |

### Important Rules:

- ✅ **Main Question**: `parent_id = null`, `depth = 0`
- ✅ **Subquestion**: `parent_id` points to parent node, `depth = parent.depth + 1`
- ✅ **Cascade Delete**: Deleting a node automatically deletes all its descendants
- ✅ **Self-Referential**: The table references itself for parent-child relationships

---

## 🎨 Frontend Features

### Visual Indicators

| Indicator                  | Meaning                                          |
|----------------------------|--------------------------------------------------|
| 🌳 Blue Border            | Main Question (root node, no parent)             |
| 🔗 Green Left Border      | Subquestion/Response (has parent)                |
| Badge: "Depth: N"         | Shows hierarchy level                            |
| Badge: "N children"       | Shows if node has child nodes                    |
| Indentation               | Visual depth indicator (24px per level)          |
| Expand/Collapse Arrows    | Navigate through hierarchy                       |

### User Actions

1. **Add Main Question**: Creates a root-level FAQ (depth 0)
2. **Add Subquestion**: Creates a child node under any existing node
3. **Edit Node**: Update question, answer, or tags
4. **Delete Node**: Removes node and ALL its descendants (with warning)
5. **Search**: Filter nodes by question or answer text
6. **Expand/Collapse**: Show/hide child nodes
7. **Expand All/Collapse All**: Bulk operations for viewing

---

## 🔌 API Endpoints

### GET `/api/faq-nodes?client_id=xxx&tree=true`

Fetch all FAQ nodes for a client.

**Query Parameters:**
- `client_id` (required): UUID of the client
- `tree` (optional): If `true`, returns hierarchical tree structure

**Response:**
```json
{
  "success": true,
  "nodes": [...],
  "count": 5,
  "asTree": true
}
```

### GET `/api/faq-nodes/:id`

Get a single FAQ node by ID.

**Response:**
```json
{
  "success": true,
  "node": {...},
  "childrenCount": 2
}
```

### POST `/api/faq-nodes`

Create a new FAQ node.

**Body:**
```json
{
  "client_id": "uuid",
  "question": "string",
  "answer": "string",
  "parent_id": "uuid or null",
  "tags": ["tag1", "tag2"],
  "metadata": {}
}
```

**Response:**
```json
{
  "success": true,
  "node": {...}
}
```

### PUT `/api/faq-nodes/:id`

Update an existing FAQ node.

**Body:**
```json
{
  "question": "string",
  "answer": "string",
  "tags": ["tag1", "tag2"],
  "metadata": {}
}
```

### DELETE `/api/faq-nodes/:id`

Delete a node and all its descendants.

**Response:**
```json
{
  "success": true,
  "deletedNodeId": "uuid",
  "cascadeDeleted": ["child-id-1", "child-id-2"],
  "cascadeCount": 2
}
```

---

## 🔄 Real-time Updates

The app uses **Supabase Realtime** to automatically refresh when data changes:

- Any user adding/editing/deleting a node triggers a refresh for all users
- No page reload needed
- Visual pulse animation shows when update occurs

---

## 🤖 Integration with Chatbot/Pinecone

### Export for Vector Database

To sync with Pinecone, fetch all nodes and prepare for embedding:

```javascript
const response = await fetch('/api/faq-nodes?client_id=xxx');
const { nodes } = await response.json();

// Format for Pinecone
const vectors = nodes.map(node => ({
  id: node.id,
  values: embedding(node.question + ' ' + (node.answer || '')),  // Your embedding function
  metadata: {
    client_id: node.client_id,
    question: node.question,
    answer: node.answer,
    parent_id: node.parent_id,
    depth: node.depth,
    tags: node.tags,
    ...node.metadata
  }
}));
```

### Why This Structure Works for Chatbot:

1. **Flat Structure**: Each node is independent (can be vectorized separately)
2. **Context Preservation**: `parent_id` maintains relationships for context
3. **Metadata Rich**: Tags, depth, and metadata help with filtering
4. **Unique IDs**: UUID ensures no conflicts in vector database

---

## 🧪 Testing Checklist for QA

### Visual Validation:

- [ ] Main questions show with blue border and 🌳 icon
- [ ] Subquestions show with green left border and 🔗 icon
- [ ] Depth badges display correctly
- [ ] Indentation increases with depth
- [ ] Children count badge appears when node has children

### Functional Validation:

- [ ] Can create main question
- [ ] Can create subquestion under any node
- [ ] Can create deeply nested hierarchies (3+ levels)
- [ ] Edit updates node correctly
- [ ] Delete shows warning for nodes with children
- [ ] Delete cascades to all descendants
- [ ] Search filters correctly
- [ ] Expand/collapse works
- [ ] Real-time updates work (test with two browser windows)

### Data Integrity:

- [ ] No orphaned nodes (all subquestions have valid parent)
- [ ] Depth values are correct
- [ ] Parent-child relationships maintained after edits
- [ ] Cascade delete removes all descendants

---

## 🔍 Troubleshooting

### "Could not find table 'faq_nodes'"

**Solution**: Table hasn't been created yet. Follow the database setup steps above.

### "Failed to fetch FAQ nodes"

**Solution**: 
1. Check Supabase credentials in `.env`
2. Verify table exists: Run `SELECT * FROM faq_nodes;` in Supabase SQL Editor
3. Check browser console for detailed errors

### Realtime updates not working

**Solution**:
1. Verify Supabase Realtime is enabled for the table
2. Check browser console for subscription errors
3. Ensure `NEXT_PUBLIC_SUPABASE_URL` and `NEXT_PUBLIC_SUPABASE_ANON_KEY` are correct

### App stuck on "Loading"

**Solution**:
1. Open browser DevTools → Network tab
2. Check if `/api/faq-nodes` request is failing
3. Look at the error response
4. Likely the table doesn't exist yet

---

## 📦 Files Changed

### New Files:
- `/app/supabase_migration.sql` - SQL to create table
- `/app/SETUP_INSTRUCTIONS.md` - Setup guide
- `/app/README_NEW_FAQ_SYSTEM.md` - This file

### Modified Files:
- `/app/app/api/[[...path]]/route.js` - Complete API rewrite
- `/app/app/page.js` - Complete frontend redesign

### Backup Files (old version):
- `/app/app/api/[[...path]]/route_old.js` - Previous API
- `/app/app/page_old.js` - Previous frontend

---

## 🎉 Once Table is Created

After creating the table in Supabase:

1. Refresh the app preview
2. You should see "No FAQ nodes yet" message
3. Click "Add Main Question" to create your first node
4. Build your FAQ hierarchy!

The app is fully functional and ready for:
- ✅ QA testing
- ✅ Client configuration
- ✅ Pinecone synchronization via n8n
- ✅ Chatbot integration

---

## 📞 Support

If you encounter any issues:
1. Check this README first
2. Verify table creation in Supabase
3. Check browser console and network tab
4. Review server logs: `tail -f /var/log/supervisor/nextjs.*.log`
