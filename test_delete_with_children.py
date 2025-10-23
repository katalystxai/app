import requests
import json

BASE_URL = "http://localhost:3000/api"

def test_delete_with_children():
    print("=" * 60)
    print("Testing DELETE with Parent-Child Relationships")
    print("=" * 60)
    
    # Create a parent FAQ
    print("\n1. Creating parent FAQ...")
    parent_faq = {
        "question": "Parent Question",
        "answer": "Parent Answer",
        "parentId": None
    }
    response = requests.post(f"{BASE_URL}/faqs", json=parent_faq)
    parent_data = response.json()
    print(f"Status: {response.status_code}")
    print(f"Response: {json.dumps(parent_data, indent=2)}")
    
    if not parent_data.get('success'):
        print("Failed to create parent FAQ")
        return
        
    parent_id = parent_data['faq']['id']
    print(f"✓ Created parent FAQ with ID: {parent_id}")
    
    # Create a child FAQ
    print("\n2. Creating child FAQ...")
    child_faq = {
        "question": "Child Question",
        "answer": "Child Answer",
        "parentId": parent_id
    }
    response = requests.post(f"{BASE_URL}/faqs", json=child_faq)
    child_data = response.json()
    print(f"Status: {response.status_code}")
    print(f"Response: {json.dumps(child_data, indent=2)}")
    
    if not child_data.get('success'):
        print("Failed to create child FAQ")
        return
        
    child_id = child_data['faq']['id']
    print(f"✓ Created child FAQ with ID: {child_id}")
    
    # Try to delete parent (should fail)
    print("\n3. Attempting to delete parent FAQ (should fail)...")
    response = requests.delete(f"{BASE_URL}/faqs/{parent_id}")
    print(f"Status: {response.status_code}")
    delete_data = response.json()
    print(f"Response: {json.dumps(delete_data, indent=2)}")
    
    if response.status_code == 400 and delete_data.get('hasChildren'):
        print("✅ Correctly prevented deletion of parent with children")
    else:
        print("❌ Parent deletion should have been prevented")
    
    # Delete child first
    print("\n4. Deleting child FAQ...")
    response = requests.delete(f"{BASE_URL}/faqs/{child_id}")
    print(f"Status: {response.status_code}")
    print(f"Response: {json.dumps(response.json(), indent=2)}")
    
    # Now try to delete parent (should succeed)
    print("\n5. Attempting to delete parent FAQ (should succeed now)...")
    response = requests.delete(f"{BASE_URL}/faqs/{parent_id}")
    print(f"Status: {response.status_code}")
    print(f"Response: {json.dumps(response.json(), indent=2)}")
    
    if response.status_code == 200 and response.json().get('success'):
        print("✅ Successfully deleted parent after removing children")
    else:
        print("❌ Parent deletion should have succeeded")
    
    # Verify all deleted
    print("\n6. Verifying all test FAQs are deleted...")
    response = requests.get(f"{BASE_URL}/faqs")
    all_faqs = response.json().get('faqs', [])
    test_faq_count = sum(1 for faq in all_faqs if faq['id'] in [parent_id, child_id])
    print(f"Test FAQs remaining: {test_faq_count}")
    
    if test_faq_count == 0:
        print("✅ All test FAQs successfully deleted")
    else:
        print("❌ Some test FAQs still remain")

if __name__ == "__main__":
    test_delete_with_children()
