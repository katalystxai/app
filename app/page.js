'use client';

import { useState, useEffect } from 'react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter, DialogDescription } from '@/components/ui/dialog';
import { Badge } from '@/components/ui/badge';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { 
  Plus, Edit, Trash2, ChevronRight, ChevronDown, Search, 
  TreePine, Link2, AlertCircle, CheckCircle2, Loader2, Shield, Award
} from 'lucide-react';
import { supabase } from '@/lib/supabase';

// Default client ID - in production, this would come from authentication
const DEFAULT_CLIENT_ID = '00000000-0000-0000-0000-000000000001';

export default function FAQNodesApp() {
  const [nodes, setNodes] = useState([]);
  const [searchQuery, setSearchQuery] = useState('');
  const [expandedNodes, setExpandedNodes] = useState(new Set());
  const [selectedNode, setSelectedNode] = useState(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const [successMessage, setSuccessMessage] = useState('');
  
  // Dialog states
  const [isAddDialogOpen, setIsAddDialogOpen] = useState(false);
  const [isEditDialogOpen, setIsEditDialogOpen] = useState(false);
  const [isDeleteDialogOpen, setIsDeleteDialogOpen] = useState(false);
  const [nodeToDelete, setNodeToDelete] = useState(null);
  
  // Form states
  const [formData, setFormData] = useState({
    question: '',
    answer: '',
    tags: [],
    parent_id: null
  });

  // Fetch all nodes on mount
  useEffect(() => {
    fetchNodes();
    
    // Subscribe to realtime changes
    const subscription = supabase
      .channel('faq_nodes_changes')
      .on('postgres_changes', 
        { event: '*', schema: 'public', table: 'faq_nodes' },
        (payload) => {
          console.log('Realtime update:', payload);
          fetchNodes(); // Refresh on any change
          showSuccess('Data updated in real-time! 🔄');
        }
      )
      .subscribe();

    return () => {
      subscription.unsubscribe();
    };
  }, []);

  const fetchNodes = async () => {
    try {
      setLoading(true);
      const response = await fetch(`/api/faq-nodes?client_id=${DEFAULT_CLIENT_ID}&tree=true`);
      const data = await response.json();
      
      if (data.success) {
        setNodes(data.nodes || []);
      } else {
        setError(data.error || 'Failed to fetch nodes');
      }
    } catch (err) {
      setError('Failed to fetch FAQ nodes. Please ensure the table is created in Supabase.');
      console.error('Fetch error:', err);
    } finally {
      setLoading(false);
    }
  };

  const showSuccess = (message) => {
    setSuccessMessage(message);
    setTimeout(() => setSuccessMessage(''), 3000);
  };

  const showError = (message) => {
    setError(message);
    setTimeout(() => setError(''), 5000);
  };

  const handleAddNode = async (parentNode = null) => {
    // Check if trying to add to a final answer node
    if (parentNode && parentNode.is_final_answer) {
      showError('Cannot add subquestions to a node marked as final answer!');
      return;
    }
    
    setFormData({
      question: '',
      answer: '',
      tags: [],
      parent_id: parentNode?.id || null
    });
    setIsAddDialogOpen(true);
  };

  const handleEditNode = (node) => {
    setFormData({
      question: node.question,
      answer: node.answer || '',
      tags: node.tags || [],
      parent_id: node.parent_id
    });
    setSelectedNode(node);
    setIsEditDialogOpen(true);
  };

  const handleDeleteNode = (node) => {
    setNodeToDelete(node);
    setIsDeleteDialogOpen(true);
  };

  const toggleFinalAnswer = async (node) => {
    if (!node.answer || !node.answer.trim()) {
      showError('Cannot mark as final answer - node has no answer!');
      return;
    }

    try {
      setSaving(true);
      const newFinalStatus = !node.is_final_answer;
      
      const response = await fetch(`/api/faq-nodes/${node.id}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          is_final_answer: newFinalStatus
        })
      });
      const data = await response.json();

      if (data.success) {
        showSuccess(
          newFinalStatus 
            ? '✅ Marked as Final Answer! No more subquestions can be added to this node.'
            : 'Final Answer status removed.'
        );
        await fetchNodes();
      } else {
        showError(data.error || 'Failed to update final answer status');
      }
    } catch (err) {
      showError('Failed to update final answer status');
      console.error('Toggle final answer error:', err);
    } finally {
      setSaving(false);
    }
  };

  const confirmDelete = async () => {
    if (!nodeToDelete) return;

    try {
      setSaving(true);
      const response = await fetch(`/api/faq-nodes/${nodeToDelete.id}`, {
        method: 'DELETE'
      });
      const data = await response.json();

      if (data.success) {
        showSuccess(
          data.cascadeCount > 0 
            ? `Node and ${data.cascadeCount} child node(s) deleted! ✅`
            : 'Node deleted successfully! ✅'
        );
        await fetchNodes();
      } else {
        showError(data.error || 'Failed to delete node');
      }
    } catch (err) {
      showError('Failed to delete node');
    } finally {
      setSaving(false);
      setIsDeleteDialogOpen(false);
      setNodeToDelete(null);
    }
  };

  const saveNode = async () => {
    if (!formData.question.trim()) {
      showError('Question is required!');
      return;
    }

    try {
      setSaving(true);
      
      if (selectedNode) {
        // Update existing node
        const response = await fetch(`/api/faq-nodes/${selectedNode.id}`, {
          method: 'PUT',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(formData)
        });
        const data = await response.json();

        if (data.success) {
          showSuccess('Node updated successfully! ✅');
          await fetchNodes();
          setIsEditDialogOpen(false);
        } else {
          showError(data.error || 'Failed to update node');
        }
      } else {
        // Create new node
        const response = await fetch('/api/faq-nodes', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            ...formData,
            client_id: DEFAULT_CLIENT_ID
          })
        });
        const data = await response.json();

        if (data.success) {
          showSuccess('Node created successfully! ✅');
          await fetchNodes();
          
          // Auto-expand parent if this is a child node
          if (formData.parent_id) {
            setExpandedNodes(prev => new Set([...prev, formData.parent_id]));
          }
          
          setIsAddDialogOpen(false);
        } else {
          if (data.isFinalAnswer) {
            showError('❌ ' + data.error);
          } else {
            showError(data.error || 'Failed to create node');
          }
        }
      }
    } catch (err) {
      showError('Failed to save node');
    } finally {
      setSaving(false);
      setSelectedNode(null);
    }
  };

  const toggleExpand = (nodeId) => {
    setExpandedNodes(prev => {
      const newSet = new Set(prev);
      if (newSet.has(nodeId)) {
        newSet.delete(nodeId);
      } else {
        newSet.add(nodeId);
      }
      return newSet;
    });
  };

  const expandAll = () => {
    const allIds = [];
    const collectIds = (nodeList) => {
      nodeList.forEach(node => {
        if (node.children && node.children.length > 0) {
          allIds.push(node.id);
          collectIds(node.children);
        }
      });
    };
    collectIds(nodes);
    setExpandedNodes(new Set(allIds));
  };

  const collapseAll = () => {
    setExpandedNodes(new Set());
  };

  // Recursive component to render node tree
  const NodeCard = ({ node, depth = 0 }) => {
    const isExpanded = expandedNodes.has(node.id);
    const hasChildren = node.children && node.children.length > 0;
    const isMainQuestion = node.parent_id === null;
    const isFinalAnswer = node.is_final_answer === true;
    const hasAnswer = node.answer && node.answer.trim();
    
    return (
      <div style={{ marginLeft: `${depth * 24}px` }} className="mb-3">
        <Card 
          className={`transition-all duration-200 hover:shadow-md ${
            isFinalAnswer 
              ? 'border-emerald-500 border-2 bg-gradient-to-br from-emerald-50 to-green-50 shadow-lg' 
              : isMainQuestion 
                ? 'border-blue-400 border-2 bg-blue-50/50' 
                : 'border-green-300 border-l-4 bg-green-50/30'
          }`}
        >
          <CardHeader className="pb-3">
            <div className="flex items-start justify-between">
              <div className="flex-1">
                <div className="flex items-center gap-2 mb-1 flex-wrap">
                  {isMainQuestion ? (
                    <TreePine className="w-5 h-5 text-blue-600" />
                  ) : (
                    <Link2 className="w-4 h-4 text-green-600" />
                  )}
                  
                  <Badge variant={isMainQuestion ? "default" : "secondary"} className="text-xs">
                    {isMainQuestion ? 'Main Question' : `Subquestion`}
                  </Badge>
                  
                  <Badge variant="outline" className="text-xs">
                    Depth: {node.depth}
                  </Badge>
                  
                  {hasChildren && (
                    <Badge variant="outline" className="text-xs bg-amber-50">
                      {node.children.length} {node.children.length === 1 ? 'child' : 'children'}
                    </Badge>
                  )}
                  
                  {isFinalAnswer && (
                    <Badge className="text-xs bg-emerald-600 hover:bg-emerald-700 font-semibold">
                      <Award className="w-3 h-3 mr-1" />
                      Final Answer
                    </Badge>
                  )}
                </div>
                
                <CardTitle className="text-lg font-semibold text-gray-800 flex items-center gap-2">
                  {hasChildren && (
                    <button
                      onClick={() => toggleExpand(node.id)}
                      className="hover:bg-gray-200 rounded p-1 transition-colors"
                    >
                      {isExpanded ? (
                        <ChevronDown className="w-5 h-5" />
                      ) : (
                        <ChevronRight className="w-5 h-5" />
                      )}
                    </button>
                  )}
                  {node.question}
                </CardTitle>
              </div>
            </div>
          </CardHeader>
          
          <CardContent className="pt-0">
            {node.answer && (
              <div className={`text-sm mb-3 pl-8 p-3 rounded-lg ${
                isFinalAnswer 
                  ? 'bg-emerald-100 border-l-4 border-emerald-600 font-medium text-emerald-900' 
                  : 'text-gray-600 bg-gray-50'
              }`}>
                {isFinalAnswer && (
                  <div className="flex items-center gap-1 text-emerald-700 font-semibold mb-2 text-xs">
                    <Shield className="w-4 h-4" />
                    CONCLUSIVE ANSWER
                  </div>
                )}
                {node.answer}
              </div>
            )}
            
            {node.tags && node.tags.length > 0 && (
              <div className="flex gap-1 mb-3 pl-8 flex-wrap">
                {node.tags.map((tag, idx) => (
                  <Badge key={idx} variant="outline" className="text-xs">
                    {tag}
                  </Badge>
                ))}
              </div>
            )}
            
            {/* Final Answer Toggle - Only show if node has an answer */}
            {hasAnswer && (
              <div className="mb-3 pl-8">
                <button
                  onClick={() => toggleFinalAnswer(node)}
                  disabled={saving}
                  className={`flex items-center gap-2 px-3 py-2 rounded-lg text-sm font-medium transition-all ${
                    isFinalAnswer
                      ? 'bg-emerald-600 text-white hover:bg-emerald-700 shadow-md'
                      : 'bg-gray-100 text-gray-700 hover:bg-gray-200 border border-gray-300'
                  }`}
                  title={isFinalAnswer 
                    ? 'Click to unmark as final answer' 
                    : 'Mark this as the final answer for this conversation chain'
                  }
                >
                  {isFinalAnswer ? (
                    <>
                      <Award className="w-4 h-4" />
                      Final Answer (Click to Unmark)
                    </>
                  ) : (
                    <>
                      <Shield className="w-4 h-4" />
                      Mark as Final Answer
                    </>
                  )}
                </button>
                {isFinalAnswer && (
                  <p className="text-xs text-emerald-700 mt-1 italic">
                    ℹ️ No more subquestions can be added to this node
                  </p>
                )}
              </div>
            )}
            
            <div className="flex gap-2 pl-8 flex-wrap">
              {!isFinalAnswer && (
                <Button
                  size="sm"
                  variant="outline"
                  onClick={() => handleAddNode(node)}
                  className="text-xs"
                >
                  <Plus className="w-3 h-3 mr-1" />
                  Add Subquestion
                </Button>
              )}
              
              <Button
                size="sm"
                variant="outline"
                onClick={() => handleEditNode(node)}
                className="text-xs"
              >
                <Edit className="w-3 h-3 mr-1" />
                Edit
              </Button>
              
              <Button
                size="sm"
                variant="outline"
                onClick={() => handleDeleteNode(node)}
                className="text-xs text-red-600 hover:text-red-700"
              >
                <Trash2 className="w-3 h-3 mr-1" />
                Delete
              </Button>
            </div>
          </CardContent>
        </Card>
        
        {/* Render children */}
        {hasChildren && isExpanded && (
          <div className="mt-2">
            {node.children.map(child => (
              <NodeCard key={child.id} node={child} depth={depth + 1} />
            ))}
          </div>
        )}
      </div>
    );
  };

  // Filter nodes based on search
  const filteredNodes = searchQuery.trim() === '' 
    ? nodes 
    : nodes.filter(node => {
        const query = searchQuery.toLowerCase();
        return node.question.toLowerCase().includes(query) || 
               (node.answer && node.answer.toLowerCase().includes(query));
      });

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-50 to-blue-50">
      <div className="container mx-auto py-8 px-4 max-w-6xl">
        {/* Header */}
        <div className="mb-8">
          <h1 className="text-4xl font-bold mb-2 text-gray-900 flex items-center gap-3">
            <TreePine className="w-10 h-10 text-blue-600" />
            Hierarchical FAQ System
          </h1>
          <p className="text-gray-600">
            Manage your FAQs with infinite branching for chatbot integration
          </p>
        </div>

        {/* Success/Error Messages */}
        {successMessage && (
          <Alert className="mb-4 bg-green-50 border-green-300">
            <CheckCircle2 className="h-4 w-4 text-green-600" />
            <AlertDescription className="text-green-800">
              {successMessage}
            </AlertDescription>
          </Alert>
        )}

        {error && (
          <Alert className="mb-4 bg-red-50 border-red-300">
            <AlertCircle className="h-4 w-4 text-red-600" />
            <AlertDescription className="text-red-800">
              {error}
            </AlertDescription>
          </Alert>
        )}

        {/* Controls */}
        <div className="mb-6 flex gap-4 flex-wrap items-center">
          <div className="flex-1 min-w-[250px] relative">
            <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400 w-5 h-5" />
            <Input
              type="text"
              placeholder="Search FAQs..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="pl-10"
            />
          </div>
          
          <Button onClick={() => handleAddNode()} className="bg-blue-600 hover:bg-blue-700">
            <Plus className="w-4 h-4 mr-2" />
            Add Main Question
          </Button>
          
          <Button onClick={expandAll} variant="outline" size="sm">
            <ChevronDown className="w-4 h-4 mr-1" />
            Expand All
          </Button>
          
          <Button onClick={collapseAll} variant="outline" size="sm">
            <ChevronRight className="w-4 h-4 mr-1" />
            Collapse All
          </Button>
        </div>

        {/* Loading State */}
        {loading && (
          <div className="text-center py-12">
            <Loader2 className="w-8 h-8 animate-spin mx-auto mb-4 text-blue-600" />
            <p className="text-gray-600">Loading FAQ nodes...</p>
          </div>
        )}

        {/* Empty State */}
        {!loading && nodes.length === 0 && (
          <Card className="text-center py-12">
            <CardContent>
              <TreePine className="w-16 h-16 mx-auto mb-4 text-gray-300" />
              <h3 className="text-xl font-semibold mb-2">No FAQ nodes yet</h3>
              <p className="text-gray-600 mb-4">
                Create your first main question to get started!
              </p>
              <Button onClick={() => handleAddNode()} className="bg-blue-600">
                <Plus className="w-4 h-4 mr-2" />
                Add Main Question
              </Button>
            </CardContent>
          </Card>
        )}

        {/* FAQ Tree */}
        {!loading && filteredNodes.length > 0 && (
          <div className="space-y-3">
            {filteredNodes.map(node => (
              <NodeCard key={node.id} node={node} depth={0} />
            ))}
          </div>
        )}

        {/* No Search Results */}
        {!loading && searchQuery && filteredNodes.length === 0 && (
          <Card className="text-center py-12">
            <CardContent>
              <Search className="w-16 h-16 mx-auto mb-4 text-gray-300" />
              <h3 className="text-xl font-semibold mb-2">No results found</h3>
              <p className="text-gray-600">
                Try a different search term
              </p>
            </CardContent>
          </Card>
        )}

        {/* Add/Edit Dialog */}
        <Dialog open={isAddDialogOpen || isEditDialogOpen} onOpenChange={() => {
          setIsAddDialogOpen(false);
          setIsEditDialogOpen(false);
          setSelectedNode(null);
        }}>
          <DialogContent className="max-w-2xl">
            <DialogHeader>
              <DialogTitle>
                {selectedNode ? 'Edit FAQ Node' : 'Add New FAQ Node'}
              </DialogTitle>
              <DialogDescription>
                {formData.parent_id 
                  ? '📝 Creating a subquestion/response' 
                  : '🌳 Creating a main question'}
              </DialogDescription>
            </DialogHeader>
            
            <div className="space-y-4">
              <div>
                <label className="block text-sm font-medium mb-2">
                  Question <span className="text-red-500">*</span>
                </label>
                <Input
                  value={formData.question}
                  onChange={(e) => setFormData({ ...formData, question: e.target.value })}
                  placeholder="Enter the question..."
                  className="w-full"
                />
              </div>
              
              <div>
                <label className="block text-sm font-medium mb-2">
                  Answer (Optional)
                </label>
                <Textarea
                  value={formData.answer}
                  onChange={(e) => setFormData({ ...formData, answer: e.target.value })}
                  placeholder="Enter the answer..."
                  rows={4}
                  className="w-full"
                />
              </div>
              
              <div>
                <label className="block text-sm font-medium mb-2">
                  Tags (comma-separated, optional)
                </label>
                <Input
                  value={(formData.tags || []).join(', ')}
                  onChange={(e) => setFormData({ 
                    ...formData, 
                    tags: e.target.value.split(',').map(t => t.trim()).filter(Boolean)
                  })}
                  placeholder="billing, technical, account..."
                  className="w-full"
                />
              </div>
            </div>
            
            <DialogFooter>
              <Button 
                variant="outline" 
                onClick={() => {
                  setIsAddDialogOpen(false);
                  setIsEditDialogOpen(false);
                  setSelectedNode(null);
                }}
                disabled={saving}
              >
                Cancel
              </Button>
              <Button 
                onClick={saveNode}
                disabled={saving}
                className="bg-blue-600 hover:bg-blue-700"
              >
                {saving ? (
                  <>
                    <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                    Saving...
                  </>
                ) : (
                  'Save Node'
                )}
              </Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>

        {/* Delete Confirmation Dialog */}
        <Dialog open={isDeleteDialogOpen} onOpenChange={setIsDeleteDialogOpen}>
          <DialogContent>
            <DialogHeader>
              <DialogTitle className="text-red-600">Confirm Deletion</DialogTitle>
              <DialogDescription>
                Are you sure you want to delete this node?
                {nodeToDelete?.children && nodeToDelete.children.length > 0 && (
                  <div className="mt-2 p-3 bg-amber-50 border border-amber-200 rounded">
                    <AlertCircle className="w-4 h-4 inline mr-2 text-amber-600" />
                    <strong>Warning:</strong> This will also delete all {nodeToDelete.children.length} child node(s) recursively!
                  </div>
                )}
              </DialogDescription>
            </DialogHeader>
            
            {nodeToDelete && (
              <div className="my-4 p-4 bg-gray-50 rounded">
                <p className="font-medium">{nodeToDelete.question}</p>
                {nodeToDelete.answer && (
                  <p className="text-sm text-gray-600 mt-2">{nodeToDelete.answer}</p>
                )}
              </div>
            )}
            
            <DialogFooter>
              <Button 
                variant="outline" 
                onClick={() => {
                  setIsDeleteDialogOpen(false);
                  setNodeToDelete(null);
                }}
                disabled={saving}
              >
                Cancel
              </Button>
              <Button 
                onClick={confirmDelete}
                disabled={saving}
                className="bg-red-600 hover:bg-red-700"
              >
                {saving ? (
                  <>
                    <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                    Deleting...
                  </>
                ) : (
                  'Delete'
                )}
              </Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>
      </div>
    </div>
  );
}
