const fetch = require('node-fetch');

async function testAPIDelete() {
  const baseUrl = 'http://localhost:3000';
  
  console.log('Testing DELETE API endpoint...\n');
  
  // Step 1: Create a test FAQ via API
  console.log('1. Creating test FAQ via POST /api/faqs...');
  const createResponse = await fetch(`${baseUrl}/api/faqs`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      question: 'API Test Delete Question',
      answer: 'API Test Delete Answer',
      parentId: null
    })
  });
  
  const createData = await createResponse.json();
  console.log('Response:', createData);
  
  if (!createData.success) {
    console.log('❌ Failed to create test FAQ');
    return;
  }
  
  const faqId = createData.faq.id;
  console.log('✅ FAQ created with ID:', faqId);
  
  // Step 2: Try to delete via API
  console.log('\n2. Deleting FAQ via DELETE /api/faqs/' + faqId + '...');
  const deleteResponse = await fetch(`${baseUrl}/api/faqs/${faqId}`, {
    method: 'DELETE'
  });
  
  const deleteData = await deleteResponse.json();
  console.log('Response status:', deleteResponse.status);
  console.log('Response data:', deleteData);
  
  if (deleteData.success) {
    console.log('✅ API delete successful!');
  } else {
    console.log('❌ API delete failed:', deleteData.error);
  }
  
  // Step 3: Verify deletion
  console.log('\n3. Verifying via GET /api/faqs...');
  const getResponse = await fetch(`${baseUrl}/api/faqs`);
  const getData = await getResponse.json();
  
  const stillExists = getData.faqs.find(f => f.id === faqId);
  if (stillExists) {
    console.log('❌ FAQ still exists in database');
  } else {
    console.log('✅ FAQ successfully deleted');
  }
}

testAPIDelete().catch(console.error);
