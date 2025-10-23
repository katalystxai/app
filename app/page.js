'use client';

import { useState, useEffect } from 'react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from '@/components/ui/dialog';
import { Plus, Edit, Trash2, ChevronRight, ChevronDown, Search } from 'lucide-react';
import { Alert, AlertDescription } from '@/components/ui/alert';

export default function FAQApp() {
  const [faqs, setFaqs] = useState([]);
  const [filteredFaqs, setFilteredFaqs] = useState([]);
  const [searchQuery, setSearchQuery] = useState('');
  const [isAddDialogOpen, setIsAddDialogOpen] = useState(false);
  const [isEditDialogOpen, setIsEditDialogOpen] = useState(false);
  const [currentFaq, setCurrentFaq] = useState(null);
  const [newFaqData, setNewFaqData] = useState({ question: '', answer: '', parentId: null });
  const [expandedFaqs, setExpandedFaqs] = useState(new Set());
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [successMessage, setSuccessMessage] = useState('');

  useEffect(() => {
    fetchFaqs();
  }, []);

  useEffect(() => {
    if (searchQuery.trim() === '') {
      setFilteredFaqs(faqs);
    } else {
      const query = searchQuery.toLowerCase();
      const filtered = faqs.filter(faq => 
        faq.question.toLowerCase().includes(query) || 
        faq.answer.toLowerCase().includes(query)
      );
      setFilteredFaqs(filtered);
      
      // Auto-expand all when searching
      if (query) {
        setExpandedFaqs(new Set(faqs.map(f => f.id)));
      }
    }
  }, [searchQuery, faqs]);

  const fetchFaqs = async () => {
    try {
      setLoading(true);
      const response = await fetch('/api/faqs');
      const data = await response.json();
      if (data.success) {
        setFaqs(data.faqs || []);
        setFilteredFaqs(data.faqs || []);
      }
    } catch (err) {
      setError('Failed to fetch FAQs');
    } finally {
      setLoading(false);
    }
  };

  const handleAddFaq = async () => {
    try {
      setError('');
      setSuccessMessage('');
      const response = await fetch('/api/faqs', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(newFaqData)
      });
      const data = await response.json();
      
      if (data.success) {
        await fetchFaqs();
        setIsAddDialogOpen(false);
        setNewFaqData({ question: '', answer: '', parentId: null });
        setSuccessMessage('FAQ added successfully!');
        
        // Auto-expand parent if adding a sub-question
        if (newFaqData.parentId) {
          setExpandedFaqs(prev => new Set([...prev, newFaqData.parentId]));
        }
        
        // Clear success message after 3 seconds
        setTimeout(() => setSuccessMessage(''), 3000);
      } else {
        setError(data.error || 'Failed to add FAQ');
      }
    } catch (err) {
      setError('Failed to add FAQ');
    }
  };

  const handleEditFaq = async () => {
    try {
      setError('');
      setSuccessMessage('');
      const response = await fetch(`/api/faqs/${currentFaq.id}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          question: currentFaq.question,
          answer: currentFaq.answer
        })
      });
      const data = await response.json();
      
      if (data.success) {
        await fetchFaqs();
        setIsEditDialogOpen(false);
        setCurrentFaq(null);
        setSuccessMessage('FAQ updated successfully!');
        // Clear success message after 3 seconds
        setTimeout(() => setSuccessMessage(''), 3000);
      } else {
        setError(data.error || 'Failed to update FAQ');
      }
    } catch (err) {
      setError('Failed to update FAQ');
    }
  };

  const handleDeleteFaq = async (id) => {
    console.log('handleDeleteFaq called with id:', id);
    
    // Clear previous messages
    setError('');
    setSuccessMessage('');
    
    // Show confirmation dialog with better messaging
    const confirmDelete = window.confirm(
      'Are you sure you want to delete this FAQ?\n\n' +
      'Note: You cannot delete an FAQ that has sub-questions. ' +
      'Please delete all sub-questions first.\n\n' +
      'Click OK to delete or Cancel to keep it.'
    );
    
    console.log('User confirmed:', confirmDelete);
    
    if (!confirmDelete) return;
    
    try {
      const response = await fetch(`/api/faqs/${id}`, {
        method: 'DELETE'
      });
      const data = await response.json();
      
      if (data.success) {
        setSuccessMessage('FAQ deleted successfully!');
        await fetchFaqs();
        // Clear success message after 3 seconds
        setTimeout(() => setSuccessMessage(''), 3000);
      } else {
        setError(data.error || 'Failed to delete FAQ');
        // Auto-scroll to error message
        window.scrollTo({ top: 0, behavior: 'smooth' });
      }
    } catch (err) {
      setError('Failed to delete FAQ. Please try again.');
      window.scrollTo({ top: 0, behavior: 'smooth' });
    }
  };

  const toggleExpanded = (id) => {
    setExpandedFaqs(prev => {
      const newSet = new Set(prev);
      if (newSet.has(id)) {
        newSet.delete(id);
      } else {
        newSet.add(id);
      }
      return newSet;
    });
  };

  const openAddDialog = (parentId = null) => {
    setNewFaqData({ question: '', answer: '', parentId });
    setIsAddDialogOpen(true);
  };

  const openEditDialog = (faq) => {
    setCurrentFaq({ ...faq });
    setIsEditDialogOpen(true);
  };

  const buildFaqTree = (faqs, parentId = null) => {
    return faqs.filter(faq => faq.parentId === parentId);
  };

  const FaqItem = ({ faq, level = 0 }) => {
    const children = buildFaqTree(filteredFaqs, faq.id);
    const hasChildren = children.length > 0;
    const isExpanded = expandedFaqs.has(faq.id);

    return (
      <div className="mb-2">
        <Card className={`${level > 0 ? 'ml-8 border-l-4 border-l-primary' : ''}`}>
          <CardContent className="p-4">
            <div className="flex items-start gap-3">
              {hasChildren && (
                <button
                  onClick={() => toggleExpanded(faq.id)}
                  className="mt-1 text-muted-foreground hover:text-foreground transition-colors"
                >
                  {isExpanded ? <ChevronDown size={20} /> : <ChevronRight size={20} />}
                </button>
              )}
              
              <div className="flex-1">
                <h3 className="font-semibold text-lg mb-2 text-foreground">{faq.question}</h3>
                <p className="text-muted-foreground mb-3">{faq.answer}</p>
                
                <div className="flex gap-2 flex-wrap">
                  <Button
                    size="sm"
                    variant="outline"
                    onClick={() => openAddDialog(faq.id)}
                  >
                    <Plus size={16} className="mr-1" />
                    Add Sub-Question
                  </Button>
                  <Button
                    size="sm"
                    variant="outline"
                    onClick={() => openEditDialog(faq)}
                  >
                    <Edit size={16} className="mr-1" />
                    Edit
                  </Button>
                  <Button
                    size="sm"
                    variant="outline"
                    onClick={() => handleDeleteFaq(faq.id)}
                    className="text-destructive hover:bg-destructive hover:text-destructive-foreground"
                  >
                    <Trash2 size={16} className="mr-1" />
                    Delete
                  </Button>
                </div>
              </div>
            </div>
          </CardContent>
        </Card>

        {hasChildren && isExpanded && (
          <div className="mt-2">
            {children.map(child => (
              <FaqItem key={child.id} faq={child} level={level + 1} />
            ))}
          </div>
        )}
      </div>
    );
  };

  const topLevelFaqs = buildFaqTree(filteredFaqs, null);

  return (
    <div className="min-h-screen bg-background">
      <div className="container mx-auto py-8 px-4">
        <div className="mb-8">
          <h1 className="text-4xl font-bold mb-2 text-foreground">FAQ Management System</h1>
          <p className="text-muted-foreground">Manage your FAQs with sub-question branching</p>
        </div>

        {error && (
          <Alert variant="destructive" className="mb-6">
            <AlertDescription>{error}</AlertDescription>
          </Alert>
        )}

        {successMessage && (
          <Alert className="mb-6 border-green-500 bg-green-50 text-green-900">
            <AlertDescription className="font-medium">{successMessage}</AlertDescription>
          </Alert>
        )}

        <div className="mb-6 flex gap-4 flex-wrap">
          <div className="flex-1 min-w-[250px]">
            <div className="relative">
              <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-muted-foreground" size={20} />
              <Input
                placeholder="Search FAQs..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="pl-10"
              />
            </div>
          </div>
          <Button onClick={() => openAddDialog()} size="lg">
            <Plus size={20} className="mr-2" />
            Add New FAQ
          </Button>
        </div>

        {loading ? (
          <div className="text-center py-12">
            <p className="text-muted-foreground">Loading FAQs...</p>
          </div>
        ) : topLevelFaqs.length === 0 ? (
          <Card>
            <CardContent className="p-12 text-center">
              <p className="text-muted-foreground mb-4">No FAQs found. Start by adding your first FAQ!</p>
              <Button onClick={() => openAddDialog()}>
                <Plus size={20} className="mr-2" />
                Add Your First FAQ
              </Button>
            </CardContent>
          </Card>
        ) : (
          <div>
            {topLevelFaqs.map(faq => (
              <FaqItem key={faq.id} faq={faq} />
            ))}
          </div>
        )}

        {/* Add FAQ Dialog */}
        <Dialog open={isAddDialogOpen} onOpenChange={setIsAddDialogOpen}>
          <DialogContent className="max-w-2xl">
            <DialogHeader>
              <DialogTitle>
                {newFaqData.parentId ? 'Add Sub-Question' : 'Add New FAQ'}
              </DialogTitle>
            </DialogHeader>
            <div className="space-y-4">
              <div>
                <label className="block text-sm font-medium mb-2">Question</label>
                <Input
                  placeholder="Enter your question"
                  value={newFaqData.question}
                  onChange={(e) => setNewFaqData({ ...newFaqData, question: e.target.value })}
                />
              </div>
              <div>
                <label className="block text-sm font-medium mb-2">Answer</label>
                <Textarea
                  placeholder="Enter your answer"
                  value={newFaqData.answer}
                  onChange={(e) => setNewFaqData({ ...newFaqData, answer: e.target.value })}
                  rows={6}
                />
              </div>
            </div>
            <DialogFooter>
              <Button variant="outline" onClick={() => setIsAddDialogOpen(false)}>
                Cancel
              </Button>
              <Button onClick={handleAddFaq} disabled={!newFaqData.question || !newFaqData.answer}>
                Add FAQ
              </Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>

        {/* Edit FAQ Dialog */}
        <Dialog open={isEditDialogOpen} onOpenChange={setIsEditDialogOpen}>
          <DialogContent className="max-w-2xl">
            <DialogHeader>
              <DialogTitle>Edit FAQ</DialogTitle>
            </DialogHeader>
            {currentFaq && (
              <div className="space-y-4">
                <div>
                  <label className="block text-sm font-medium mb-2">Question</label>
                  <Input
                    placeholder="Enter your question"
                    value={currentFaq.question}
                    onChange={(e) => setCurrentFaq({ ...currentFaq, question: e.target.value })}
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium mb-2">Answer</label>
                  <Textarea
                    placeholder="Enter your answer"
                    value={currentFaq.answer}
                    onChange={(e) => setCurrentFaq({ ...currentFaq, answer: e.target.value })}
                    rows={6}
                  />
                </div>
              </div>
            )}
            <DialogFooter>
              <Button variant="outline" onClick={() => setIsEditDialogOpen(false)}>
                Cancel
              </Button>
              <Button onClick={handleEditFaq} disabled={!currentFaq?.question || !currentFaq?.answer}>
                Save Changes
              </Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>
      </div>
    </div>
  );
}