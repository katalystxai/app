import requests
import json

BASE_URL = "http://localhost:3000/api"

def test_delete_functionality():
    print("=" * 60)
    print("Testing DELETE Functionality")
    print("=" * 60)
    
    # First, let's get all FAQs to see what we have
    print("\n1. Fetching all FAQs...")
    response = requests.get(f"{BASE_URL}/faqs")
    print(f"Status Code: {response.status_code}")
    data = response.json()
    print(f"Response: {json.dumps(data, indent=2)}")
    
    if data.get('success') and data.get('faqs'):
        faqs = data['faqs']
        print(f"\nTotal FAQs: {len(faqs)}")
        
        # Find an FAQ without children to delete
        faq_to_delete = None
        for faq in faqs:
            # Check if this FAQ has any children
            has_children = any(f['parentId'] == faq['id'] for f in faqs)
            if not has_children:
                faq_to_delete = faq
                break
        
        if faq_to_delete:
            print(f"\n2. Found FAQ to delete (no children):")
            print(f"   ID: {faq_to_delete['id']}")
            print(f"   Question: {faq_to_delete['question']}")
            
            # Try to delete it
            print(f"\n3. Attempting to delete FAQ {faq_to_delete['id']}...")
            delete_response = requests.delete(f"{BASE_URL}/faqs/{faq_to_delete['id']}")
            print(f"Status Code: {delete_response.status_code}")
            print(f"Response: {json.dumps(delete_response.json(), indent=2)}")
            
            # Verify deletion
            print(f"\n4. Verifying deletion...")
            verify_response = requests.get(f"{BASE_URL}/faqs")
            verify_data = verify_response.json()
            remaining_faqs = verify_data.get('faqs', [])
            deleted = not any(f['id'] == faq_to_delete['id'] for f in remaining_faqs)
            print(f"FAQ deleted successfully: {deleted}")
            
        else:
            print("\n2. All FAQs have children, creating a test FAQ to delete...")
            # Create a test FAQ without children
            new_faq = {
                "question": "Test question for deletion",
                "answer": "This is a test answer",
                "parentId": None
            }
            create_response = requests.post(f"{BASE_URL}/faqs", json=new_faq)
            print(f"Create Status Code: {create_response.status_code}")
            create_data = create_response.json()
            print(f"Create Response: {json.dumps(create_data, indent=2)}")
            
            if create_data.get('success') and create_data.get('faq'):
                created_faq_id = create_data['faq']['id']
                print(f"\n3. Created test FAQ with ID: {created_faq_id}")
                
                # Now delete it
                print(f"\n4. Attempting to delete test FAQ...")
                delete_response = requests.delete(f"{BASE_URL}/faqs/{created_faq_id}")
                print(f"Status Code: {delete_response.status_code}")
                print(f"Response: {json.dumps(delete_response.json(), indent=2)}")
    else:
        print("\nNo FAQs found or error fetching FAQs")
        print("Creating a test FAQ to delete...")
        # Create a test FAQ
        new_faq = {
            "question": "Test question for deletion",
            "answer": "This is a test answer",
            "parentId": None
        }
        create_response = requests.post(f"{BASE_URL}/faqs", json=new_faq)
        print(f"Create Status Code: {create_response.status_code}")
        create_data = create_response.json()
        print(f"Create Response: {json.dumps(create_data, indent=2)}")
        
        if create_data.get('success') and create_data.get('faq'):
            created_faq_id = create_data['faq']['id']
            print(f"\nCreated test FAQ with ID: {created_faq_id}")
            
            # Now delete it
            print(f"\nAttempting to delete test FAQ...")
            delete_response = requests.delete(f"{BASE_URL}/faqs/{created_faq_id}")
            print(f"Status Code: {delete_response.status_code}")
            print(f"Response: {json.dumps(delete_response.json(), indent=2)}")

if __name__ == "__main__":
    test_delete_functionality()
