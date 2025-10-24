import { NextResponse } from 'next/server';
import { supabase } from '../../../lib/supabase.js';
import { v4 as uuidv4 } from 'uuid';

// Helper function to build hierarchical tree structure
function buildTree(nodes) {
  const nodeMap = new Map();
  const roots = [];

  // First pass: create map of all nodes
  nodes.forEach(node => {
    nodeMap.set(node.id, { ...node, children: [] });
  });

  // Second pass: build parent-child relationships
  nodes.forEach(node => {
    if (node.parent_id === null) {
      roots.push(nodeMap.get(node.id));
    } else {
      const parent = nodeMap.get(node.parent_id);
      if (parent) {
        parent.children.push(nodeMap.get(node.id));
      }
    }
  });

  return roots;
}

// Helper function to get all descendant IDs (for cascade delete verification)
async function getDescendantIds(nodeId) {
  const descendants = [];
  
  const { data: children } = await supabase
    .from('faq_nodes')
    .select('id')
    .eq('parent_id', nodeId);
  
  if (children && children.length > 0) {
    for (const child of children) {
      descendants.push(child.id);
      const childDescendants = await getDescendantIds(child.id);
      descendants.push(...childDescendants);
    }
  }
  
  return descendants;
}

// Helper function to get all node IDs in the same chain (root to leaves)
async function getChainNodeIds(nodeId) {
  const chainIds = [];
  
  // Get the node to find its root
  const { data: currentNode } = await supabase
    .from('faq_nodes')
    .select('*')
    .eq('id', nodeId)
    .maybeSingle();
  
  if (!currentNode) return chainIds;
  
  // Find the root of this chain
  let rootId = nodeId;
  let parentId = currentNode.parent_id;
  
  while (parentId) {
    rootId = parentId;
    const { data: parent } = await supabase
      .from('faq_nodes')
      .select('parent_id')
      .eq('id', parentId)
      .maybeSingle();
    
    if (!parent) break;
    parentId = parent.parent_id;
  }
  
  // Now get all descendants from the root (entire chain)
  chainIds.push(rootId);
  const descendants = await getDescendantIds(rootId);
  chainIds.push(...descendants);
  
  return chainIds;
}

export async function GET(request) {
  try {
    const url = new URL(request.url);
    const path = url.pathname.replace('/api/', '');

    // GET /api/faq-nodes?client_id=xxx&tree=true
    if (path === 'faq-nodes') {
      const clientId = url.searchParams.get('client_id');
      const asTree = url.searchParams.get('tree') === 'true';

      if (!clientId) {
        return NextResponse.json({ error: 'client_id is required' }, { status: 400 });
      }

      let query = supabase
        .from('faq_nodes')
        .select('*')
        .eq('client_id', clientId)
        .order('depth', { ascending: true })
        .order('created_at', { ascending: true });

      const { data: nodes, error } = await query;

      if (error) {
        console.error('Supabase GET error:', error);
        return NextResponse.json({ error: error.message }, { status: 500 });
      }

      // If tree structure requested, build hierarchy
      const result = asTree ? buildTree(nodes || []) : (nodes || []);

      return NextResponse.json({ 
        success: true, 
        nodes: result,
        count: nodes?.length || 0,
        asTree
      });
    }

    // GET /api/faq-nodes/:id - Get single node
    if (path.startsWith('faq-nodes/')) {
      const id = path.replace('faq-nodes/', '');
      
      const { data: node, error } = await supabase
        .from('faq_nodes')
        .select('*')
        .eq('id', id)
        .maybeSingle();

      if (error) {
        return NextResponse.json({ error: error.message }, { status: 500 });
      }

      if (!node) {
        return NextResponse.json({ error: 'Node not found' }, { status: 404 });
      }

      // Get children count
      const { data: children } = await supabase
        .from('faq_nodes')
        .select('id')
        .eq('parent_id', id);

      return NextResponse.json({ 
        success: true, 
        node,
        childrenCount: children?.length || 0
      });
    }

    return NextResponse.json({ error: 'Not found' }, { status: 404 });
  } catch (error) {
    console.error('GET Error:', error);
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}

export async function POST(request) {
  try {
    const url = new URL(request.url);
    const path = url.pathname.replace('/api/', '');

    // POST /api/faq-nodes - Create new node
    if (path === 'faq-nodes') {
      const body = await request.json();
      const { client_id, question, answer, parent_id = null, tags = [], metadata = {}, is_final_answer = false } = body;

      if (!client_id) {
        return NextResponse.json({ error: 'client_id is required' }, { status: 400 });
      }

      if (!question) {
        return NextResponse.json({ error: 'question is required' }, { status: 400 });
      }

      // Validate: Cannot add child to a node marked as final answer
      if (parent_id) {
        const { data: parent } = await supabase
          .from('faq_nodes')
          .select('depth, is_final_answer')
          .eq('id', parent_id)
          .maybeSingle();

        if (!parent) {
          return NextResponse.json({ error: 'Parent node not found' }, { status: 404 });
        }

        if (parent.is_final_answer) {
          return NextResponse.json({ 
            error: 'Cannot add subquestions to a node marked as final answer',
            isFinalAnswer: true
          }, { status: 400 });
        }

        // Calculate depth
        var depth = parent.depth + 1;
      } else {
        var depth = 0;
      }

      // If marking as final answer, unmark any existing final answers in the chain
      if (is_final_answer && parent_id) {
        const chainIds = await getChainNodeIds(parent_id);
        if (chainIds.length > 0) {
          await supabase
            .from('faq_nodes')
            .update({ is_final_answer: false })
            .in('id', chainIds);
        }
      }

      const newNode = {
        id: uuidv4(),
        client_id,
        question,
        answer: answer || null,
        parent_id: parent_id || null,
        depth,
        tags: tags || [],
        metadata: metadata || {},
        is_final_answer: is_final_answer || false,
        created_at: new Date().toISOString(),
        updated_at: new Date().toISOString()
      };

      const { data, error } = await supabase
        .from('faq_nodes')
        .insert([newNode])
        .select()
        .single();

      if (error) {
        console.error('Supabase INSERT error:', error);
        return NextResponse.json({ error: error.message }, { status: 500 });
      }

      return NextResponse.json({ success: true, node: data }, { status: 201 });
    }

    return NextResponse.json({ error: 'Not found' }, { status: 404 });
  } catch (error) {
    console.error('POST Error:', error);
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}

export async function PUT(request) {
  try {
    const url = new URL(request.url);
    const path = url.pathname.replace('/api/', '');

    // PUT /api/faq-nodes/:id - Update node
    if (path.startsWith('faq-nodes/')) {
      const id = path.replace('faq-nodes/', '');
      const body = await request.json();
      const { question, answer, tags, metadata, is_final_answer } = body;

      // If toggling final answer status
      if (is_final_answer !== undefined) {
        if (is_final_answer) {
          // Unmark any existing final answers in the chain
          const chainIds = await getChainNodeIds(id);
          if (chainIds.length > 0) {
            // First unmark all in chain
            await supabase
              .from('faq_nodes')
              .update({ is_final_answer: false })
              .in('id', chainIds);
          }
        }
      }

      const updateData = {
        updated_at: new Date().toISOString()
      };

      if (question !== undefined) updateData.question = question;
      if (answer !== undefined) updateData.answer = answer;
      if (tags !== undefined) updateData.tags = tags;
      if (metadata !== undefined) updateData.metadata = metadata;
      if (is_final_answer !== undefined) updateData.is_final_answer = is_final_answer;

      const { data, error } = await supabase
        .from('faq_nodes')
        .update(updateData)
        .eq('id', id)
        .select()
        .maybeSingle();

      if (error) {
        console.error('Supabase UPDATE error:', error);
        return NextResponse.json({ error: error.message }, { status: 500 });
      }

      if (!data) {
        return NextResponse.json({ error: 'Node not found' }, { status: 404 });
      }

      return NextResponse.json({ success: true, node: data });
    }

    return NextResponse.json({ error: 'Not found' }, { status: 404 });
  } catch (error) {
    console.error('PUT Error:', error);
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}

export async function DELETE(request) {
  try {
    const url = new URL(request.url);
    const path = url.pathname.replace('/api/', '');

    // DELETE /api/faq-nodes/:id - Delete node and all descendants
    if (path.startsWith('faq-nodes/')) {
      const id = path.replace('faq-nodes/', '');

      // Check if node has children
      const { data: children } = await supabase
        .from('faq_nodes')
        .select('id')
        .eq('parent_id', id);

      const hasChildren = children && children.length > 0;

      // Get all descendant IDs for reporting
      const descendantIds = hasChildren ? await getDescendantIds(id) : [];

      // Delete node (cascade will handle children due to ON DELETE CASCADE)
      const { error } = await supabase
        .from('faq_nodes')
        .delete()
        .eq('id', id);

      if (error) {
        console.error('Supabase DELETE error:', error);
        return NextResponse.json({ error: error.message }, { status: 500 });
      }

      return NextResponse.json({ 
        success: true,
        deletedNodeId: id,
        cascadeDeleted: descendantIds,
        cascadeCount: descendantIds.length
      });
    }

    return NextResponse.json({ error: 'Not found' }, { status: 404 });
  } catch (error) {
    console.error('DELETE Error:', error);
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}

export async function PATCH(request) {
  return PUT(request);
}
