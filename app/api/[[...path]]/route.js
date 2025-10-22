import { MongoClient } from 'mongodb';
import { NextResponse } from 'next/server';
import { v4 as uuidv4 } from 'uuid';

const client = new MongoClient(process.env.MONGO_URL);
let db;

async function connectDB() {
  if (!db) {
    await client.connect();
    db = client.db('faqapp');
  }
  return db;
}

export async function GET(request) {
  try {
    const url = new URL(request.url);
    const path = url.pathname.replace('/api/', '');

    if (path === 'faqs') {
      const db = await connectDB();
      const faqs = await db.collection('faqs').find({}).sort({ order: 1 }).toArray();
      
      // Remove MongoDB _id field
      const cleanFaqs = faqs.map(({ _id, ...faq }) => faq);
      
      return NextResponse.json({ success: true, faqs: cleanFaqs });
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

      const db = await connectDB();
      
      // Get max order for this level
      const maxOrderFaq = await db.collection('faqs')
        .find({ parentId })
        .sort({ order: -1 })
        .limit(1)
        .toArray();
      
      const order = maxOrderFaq.length > 0 ? maxOrderFaq[0].order + 1 : 0;

      const newFaq = {
        id: uuidv4(),
        question,
        answer,
        parentId,
        order,
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString()
      };

      await db.collection('faqs').insertOne(newFaq);
      
      const { _id, ...cleanFaq } = newFaq;
      return NextResponse.json({ success: true, faq: cleanFaq });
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

      const db = await connectDB();
      const result = await db.collection('faqs').updateOne(
        { id },
        { 
          $set: { 
            question, 
            answer,
            updatedAt: new Date().toISOString()
          } 
        }
      );

      if (result.matchedCount === 0) {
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
      const db = await connectDB();
      
      // Check if FAQ has children
      const children = await db.collection('faqs').find({ parentId: id }).toArray();
      if (children.length > 0) {
        return NextResponse.json({ 
          error: 'Cannot delete FAQ with sub-questions. Delete sub-questions first.',
          hasChildren: true 
        }, { status: 400 });
      }

      const result = await db.collection('faqs').deleteOne({ id });

      if (result.deletedCount === 0) {
        return NextResponse.json({ error: 'FAQ not found' }, { status: 404 });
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