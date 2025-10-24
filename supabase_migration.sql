-- Create faq_nodes table for hierarchical FAQ structure
-- This table supports infinite branching with parent-child relationships

CREATE TABLE IF NOT EXISTS faq_nodes (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  client_id uuid NOT NULL,
  question text NOT NULL,
  answer text,
  parent_id uuid REFERENCES faq_nodes(id) ON DELETE CASCADE,
  depth integer NOT NULL DEFAULT 0,
  tags text[],
  metadata jsonb DEFAULT '{}'::jsonb,
  is_final_answer boolean DEFAULT false,
  created_at timestamptz DEFAULT now(),
  updated_at timestamptz DEFAULT now()
);

-- Create indexes for better performance
CREATE INDEX IF NOT EXISTS idx_faq_nodes_client_id ON faq_nodes(client_id);
CREATE INDEX IF NOT EXISTS idx_faq_nodes_parent_id ON faq_nodes(parent_id);
CREATE INDEX IF NOT EXISTS idx_faq_nodes_depth ON faq_nodes(depth);
CREATE INDEX IF NOT EXISTS idx_faq_nodes_is_final_answer ON faq_nodes(is_final_answer) WHERE is_final_answer = true;

-- Create function to automatically update updated_at timestamp
CREATE OR REPLACE FUNCTION update_updated_at_column()
RETURNS TRIGGER AS $$
BEGIN
    NEW.updated_at = now();
    RETURN NEW;
END;
$$ language 'plpgsql';

-- Create trigger to auto-update updated_at
CREATE TRIGGER update_faq_nodes_updated_at 
    BEFORE UPDATE ON faq_nodes 
    FOR EACH ROW 
    EXECUTE FUNCTION update_updated_at_column();

-- Enable Row Level Security (optional - uncomment if needed)
-- ALTER TABLE faq_nodes ENABLE ROW LEVEL SECURITY;

-- Create policy to allow all operations (adjust based on your auth requirements)
-- CREATE POLICY "Allow all operations on faq_nodes" 
--   ON faq_nodes FOR ALL 
--   USING (true) 
--   WITH CHECK (true);

COMMENT ON TABLE faq_nodes IS 'Hierarchical FAQ structure supporting infinite branching for chatbot integration';
COMMENT ON COLUMN faq_nodes.parent_id IS 'Self-referential link to parent node. NULL for root/main questions';
COMMENT ON COLUMN faq_nodes.depth IS 'Hierarchy level: 0 for root, increases with each child level';
COMMENT ON COLUMN faq_nodes.metadata IS 'Additional information like category, author, status, etc.';
COMMENT ON COLUMN faq_nodes.is_final_answer IS 'Marks this node as the conclusive answer for the question chain. Only one node per chain can be marked as final. Prevents adding subquestions to this node.';
