import { NextResponse } from 'next/server';
import { supabase } from '../../../lib/supabase.js';
import { v4 as uuidv4 } from 'uuid';

export async function GET(request) {
  try {
    const url = new URL(request.url);
    const path = url.pathname.replace('/api/', '');

    if (path === 'faqs') {
      const { data: faqs, error } = await supabase
        .from('faqs')
        .select('*')
        .order('order', { ascending: true });
      
      if (error) {
        console.error('Supabase GET error:', error);
        return NextResponse.json({ error: error.message }, { status: 500 });
      }
      
      return NextResponse.json({ success: true, faqs: faqs || [] });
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

    if (path === 'faqs') {
      const body = await request.json();
      const { question, answer, parentId = null } = body;

      if (!question || !answer) {
        return NextResponse.json({ error: 'Question and answer are required' }, { status: 400 });
      }

      // Get max order for this level
      const { data: maxOrderFaq, error: maxOrderError } = await supabase
        .from('faqs')
        .select('order')
        .eq('parentId', parentId)
        .order('order', { ascending: false })
        .limit(1)
        .maybeSingle();
      
      if (maxOrderError && maxOrderError.code !== 'PGRST116') {
        console.error('Error getting max order:', maxOrderError);
        return NextResponse.json({ error: maxOrderError.message }, { status: 500 });
      }
      
      const order = maxOrderFaq ? maxOrderFaq.order + 1 : 0;

      const newFaq = {
        id: uuidv4(),
        question,
        answer,
        parentId,
        order,
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString()
      };

      const { data, error } = await supabase
        .from('faqs')
        .insert([newFaq])
        .select()
        .single();
      
      if (error) {
        console.error('Supabase INSERT error:', error);
        return NextResponse.json({ error: error.message }, { status: 500 });
      }

      return NextResponse.json({ success: true, faq: data });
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

    if (path.startsWith('faqs/')) {
      const id = path.replace('faqs/', '');
      const body = await request.json();
      const { question, answer } = body;

      if (!question || !answer) {
        return NextResponse.json({ error: 'Question and answer are required' }, { status: 400 });
      }

      const { data, error } = await supabase
        .from('faqs')
        .update({ 
          question, 
          answer,
          updatedAt: new Date().toISOString()
        })
        .eq('id', id)
        .select()
        .maybeSingle();

      if (error) {
        console.error('Supabase UPDATE error:', error);
        return NextResponse.json({ error: error.message }, { status: 500 });
      }

      if (!data) {
        return NextResponse.json({ error: 'FAQ not found' }, { status: 404 });
      }

      return NextResponse.json({ success: true });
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

    if (path.startsWith('faqs/')) {
      const id = path.replace('faqs/', '');
      
      // Check if FAQ has children
      const { data: children, error: childrenError } = await supabase
        .from('faqs')
        .select('id')
        .eq('parentId', id);
      
      if (childrenError) {
        console.error('Error checking children:', childrenError);
        return NextResponse.json({ error: childrenError.message }, { status: 500 });
      }
      
      if (children && children.length > 0) {
        return NextResponse.json({ 
          error: 'Cannot delete FAQ with sub-questions. Delete sub-questions first.',
          hasChildren: true 
        }, { status: 400 });
      }

      const { error } = await supabase
        .from('faqs')
        .delete()
        .eq('id', id);

      if (error) {
        console.error('Supabase DELETE error:', error);
        return NextResponse.json({ error: error.message }, { status: 500 });
      }

      return NextResponse.json({ success: true });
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