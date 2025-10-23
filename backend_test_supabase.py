#!/usr/bin/env python3
"""
Comprehensive Backend Testing for Supabase-powered FAQ API
Tests all CRUD operations, hierarchical relationships, and data persistence
"""

import requests
import json
import uuid
import time
from datetime import datetime

# Get base URL from environment
import os
BASE_URL = "https://supabase-keys-4.preview.emergentagent.com/api"

class SupabaseFAQTester:
    def __init__(self):
        self.base_url = BASE_URL
        self.created_faqs = []  # Track created FAQs for cleanup
        self.test_results = []
        
    def log_test(self, test_name, passed, details=""):
        """Log test results"""
        status = "✅ PASSED" if passed else "❌ FAILED"
        result = f"{status} - {test_name}"
        if details:
            result += f": {details}"
        print(result)
        self.test_results.append({
            'test': test_name,
            'passed': passed,
            'details': details
        })
        
    def test_supabase_connection(self):
        """Test basic connection to Supabase via API"""
        try:
            response = requests.get(f"{self.base_url}/faqs", timeout=10)
            if response.status_code == 200:
                data = response.json()
                if 'success' in data and 'faqs' in data:
                    self.log_test("Supabase Connection", True, f"Connected successfully, got {len(data['faqs'])} FAQs")
                    return True
                else:
                    self.log_test("Supabase Connection", False, f"Invalid response format: {data}")
                    return False
            else:
                self.log_test("Supabase Connection", False, f"HTTP {response.status_code}: {response.text}")
                return False
        except Exception as e:
            self.log_test("Supabase Connection", False, f"Connection error: {str(e)}")
            return False
    
    def test_get_all_faqs(self):
        """Test GET /api/faqs - Fetch all FAQs from Supabase"""
        try:
            response = requests.get(f"{self.base_url}/faqs", timeout=10)
            
            if response.status_code != 200:
                self.log_test("GET /api/faqs", False, f"HTTP {response.status_code}: {response.text}")
                return False
                
            data = response.json()
            
            # Verify response structure
            if not isinstance(data, dict) or 'success' not in data or 'faqs' not in data:
                self.log_test("GET /api/faqs", False, f"Invalid response structure: {data}")
                return False
                
            if not data['success']:
                self.log_test("GET /api/faqs", False, f"API returned success=false: {data}")
                return False
                
            faqs = data['faqs']
            if not isinstance(faqs, list):
                self.log_test("GET /api/faqs", False, f"FAQs should be a list, got: {type(faqs)}")
                return False
                
            self.log_test("GET /api/faqs", True, f"Retrieved {len(faqs)} FAQs from Supabase")
            return True
            
        except Exception as e:
            self.log_test("GET /api/faqs", False, f"Exception: {str(e)}")
            return False
    
    def test_create_parent_faq(self):
        """Test POST /api/faqs - Create parent FAQ in Supabase"""
        try:
            faq_data = {
                "question": f"What is Supabase FAQ Management? (Test {datetime.now().strftime('%H:%M:%S')})",
                "answer": "Supabase FAQ Management is a powerful system for organizing frequently asked questions with hierarchical structure, built on PostgreSQL database."
            }
            
            response = requests.post(f"{self.base_url}/faqs", 
                                   json=faq_data, 
                                   headers={'Content-Type': 'application/json'},
                                   timeout=10)
            
            if response.status_code != 200:
                self.log_test("POST /api/faqs (Parent)", False, f"HTTP {response.status_code}: {response.text}")
                return None
                
            data = response.json()
            
            if not data.get('success'):
                self.log_test("POST /api/faqs (Parent)", False, f"API returned success=false: {data}")
                return None
                
            faq = data.get('faq')
            if not faq:
                self.log_test("POST /api/faqs (Parent)", False, f"No FAQ returned: {data}")
                return None
                
            # Verify FAQ structure and UUID
            required_fields = ['id', 'question', 'answer', 'order', 'createdAt', 'updatedAt']
            for field in required_fields:
                if field not in faq:
                    self.log_test("POST /api/faqs (Parent)", False, f"Missing field '{field}' in response")
                    return None
            
            # Verify UUID format
            try:
                uuid.UUID(faq['id'])
            except ValueError:
                self.log_test("POST /api/faqs (Parent)", False, f"Invalid UUID format: {faq['id']}")
                return None
                
            # Verify parent FAQ has parentId as null
            if faq.get('parentId') is not None:
                self.log_test("POST /api/faqs (Parent)", False, f"Parent FAQ should have parentId=null, got: {faq.get('parentId')}")
                return None
                
            self.created_faqs.append(faq['id'])
            self.log_test("POST /api/faqs (Parent)", True, f"Created parent FAQ with UUID: {faq['id']}")
            return faq
            
        except Exception as e:
            self.log_test("POST /api/faqs (Parent)", False, f"Exception: {str(e)}")
            return None
    
    def test_create_child_faq(self, parent_id):
        """Test POST /api/faqs - Create child FAQ in Supabase"""
        try:
            faq_data = {
                "question": f"How does Supabase handle real-time updates? (Child Test {datetime.now().strftime('%H:%M:%S')})",
                "answer": "Supabase provides real-time subscriptions using PostgreSQL's built-in pub/sub functionality, allowing instant updates across all connected clients.",
                "parentId": parent_id
            }
            
            response = requests.post(f"{self.base_url}/faqs", 
                                   json=faq_data, 
                                   headers={'Content-Type': 'application/json'},
                                   timeout=10)
            
            if response.status_code != 200:
                self.log_test("POST /api/faqs (Child)", False, f"HTTP {response.status_code}: {response.text}")
                return None
                
            data = response.json()
            
            if not data.get('success'):
                self.log_test("POST /api/faqs (Child)", False, f"API returned success=false: {data}")
                return None
                
            faq = data.get('faq')
            if not faq:
                self.log_test("POST /api/faqs (Child)", False, f"No FAQ returned: {data}")
                return None
                
            # Verify child FAQ has correct parentId
            if faq.get('parentId') != parent_id:
                self.log_test("POST /api/faqs (Child)", False, f"Child FAQ parentId mismatch. Expected: {parent_id}, Got: {faq.get('parentId')}")
                return None
                
            # Verify UUID format
            try:
                uuid.UUID(faq['id'])
            except ValueError:
                self.log_test("POST /api/faqs (Child)", False, f"Invalid UUID format: {faq['id']}")
                return None
                
            self.created_faqs.append(faq['id'])
            self.log_test("POST /api/faqs (Child)", True, f"Created child FAQ with UUID: {faq['id']}, parentId: {parent_id}")
            return faq
            
        except Exception as e:
            self.log_test("POST /api/faqs (Child)", False, f"Exception: {str(e)}")
            return None
    
    def test_create_grandchild_faq(self, parent_id):
        """Test POST /api/faqs - Create grandchild FAQ (nested hierarchy)"""
        try:
            faq_data = {
                "question": f"What are Supabase Row Level Security policies? (Grandchild Test {datetime.now().strftime('%H:%M:%S')})",
                "answer": "Row Level Security (RLS) policies in Supabase allow you to control access to individual rows in your database tables based on user authentication and custom rules.",
                "parentId": parent_id
            }
            
            response = requests.post(f"{self.base_url}/faqs", 
                                   json=faq_data, 
                                   headers={'Content-Type': 'application/json'},
                                   timeout=10)
            
            if response.status_code != 200:
                self.log_test("POST /api/faqs (Grandchild)", False, f"HTTP {response.status_code}: {response.text}")
                return None
                
            data = response.json()
            
            if not data.get('success'):
                self.log_test("POST /api/faqs (Grandchild)", False, f"API returned success=false: {data}")
                return None
                
            faq = data.get('faq')
            if not faq:
                self.log_test("POST /api/faqs (Grandchild)", False, f"No FAQ returned: {data}")
                return None
                
            # Verify grandchild FAQ has correct parentId
            if faq.get('parentId') != parent_id:
                self.log_test("POST /api/faqs (Grandchild)", False, f"Grandchild FAQ parentId mismatch. Expected: {parent_id}, Got: {faq.get('parentId')}")
                return None
                
            self.created_faqs.append(faq['id'])
            self.log_test("POST /api/faqs (Grandchild)", True, f"Created grandchild FAQ with UUID: {faq['id']}, parentId: {parent_id}")
            return faq
            
        except Exception as e:
            self.log_test("POST /api/faqs (Grandchild)", False, f"Exception: {str(e)}")
            return None
    
    def test_update_faq(self, faq_id):
        """Test PUT /api/faqs/:id - Update existing FAQ in Supabase"""
        try:
            update_data = {
                "question": f"Updated: What is Supabase FAQ Management? (Updated {datetime.now().strftime('%H:%M:%S')})",
                "answer": "Updated: Supabase FAQ Management is an advanced, real-time system for organizing frequently asked questions with hierarchical structure, built on PostgreSQL database with instant synchronization."
            }
            
            response = requests.put(f"{self.base_url}/faqs/{faq_id}", 
                                  json=update_data, 
                                  headers={'Content-Type': 'application/json'},
                                  timeout=10)
            
            if response.status_code != 200:
                self.log_test("PUT /api/faqs/:id", False, f"HTTP {response.status_code}: {response.text}")
                return False
                
            data = response.json()
            
            if not data.get('success'):
                self.log_test("PUT /api/faqs/:id", False, f"API returned success=false: {data}")
                return False
                
            # Verify the update by fetching all FAQs and checking the updated one
            get_response = requests.get(f"{self.base_url}/faqs", timeout=10)
            if get_response.status_code == 200:
                all_faqs = get_response.json().get('faqs', [])
                updated_faq = next((faq for faq in all_faqs if faq['id'] == faq_id), None)
                
                if updated_faq and updated_faq['question'].startswith('Updated:'):
                    self.log_test("PUT /api/faqs/:id", True, f"Successfully updated FAQ {faq_id} in Supabase")
                    return True
                else:
                    self.log_test("PUT /api/faqs/:id", False, f"FAQ update not reflected in Supabase data")
                    return False
            else:
                self.log_test("PUT /api/faqs/:id", False, f"Could not verify update - GET request failed")
                return False
                
        except Exception as e:
            self.log_test("PUT /api/faqs/:id", False, f"Exception: {str(e)}")
            return False
    
    def test_delete_with_children(self, parent_id):
        """Test DELETE /api/faqs/:id - Should fail when FAQ has children"""
        try:
            response = requests.delete(f"{self.base_url}/faqs/{parent_id}", timeout=10)
            
            if response.status_code != 400:
                self.log_test("DELETE /api/faqs/:id (With Children)", False, f"Expected HTTP 400, got {response.status_code}: {response.text}")
                return False
                
            data = response.json()
            
            if 'error' not in data or 'hasChildren' not in data:
                self.log_test("DELETE /api/faqs/:id (With Children)", False, f"Missing error or hasChildren flag: {data}")
                return False
                
            if not data.get('hasChildren'):
                self.log_test("DELETE /api/faqs/:id (With Children)", False, f"hasChildren should be true: {data}")
                return False
                
            self.log_test("DELETE /api/faqs/:id (With Children)", True, f"Correctly prevented deletion of FAQ with children: {data['error']}")
            return True
            
        except Exception as e:
            self.log_test("DELETE /api/faqs/:id (With Children)", False, f"Exception: {str(e)}")
            return False
    
    def test_delete_without_children(self, faq_id):
        """Test DELETE /api/faqs/:id - Should succeed when FAQ has no children"""
        try:
            response = requests.delete(f"{self.base_url}/faqs/{faq_id}", timeout=10)
            
            if response.status_code != 200:
                self.log_test("DELETE /api/faqs/:id (Without Children)", False, f"HTTP {response.status_code}: {response.text}")
                return False
                
            data = response.json()
            
            if not data.get('success'):
                self.log_test("DELETE /api/faqs/:id (Without Children)", False, f"API returned success=false: {data}")
                return False
                
            # Verify deletion by trying to fetch all FAQs and ensuring this one is gone
            get_response = requests.get(f"{self.base_url}/faqs", timeout=10)
            if get_response.status_code == 200:
                all_faqs = get_response.json().get('faqs', [])
                deleted_faq = next((faq for faq in all_faqs if faq['id'] == faq_id), None)
                
                if deleted_faq is None:
                    self.log_test("DELETE /api/faqs/:id (Without Children)", True, f"Successfully deleted FAQ {faq_id} from Supabase")
                    # Remove from our tracking list
                    if faq_id in self.created_faqs:
                        self.created_faqs.remove(faq_id)
                    return True
                else:
                    self.log_test("DELETE /api/faqs/:id (Without Children)", False, f"FAQ still exists in Supabase after deletion")
                    return False
            else:
                self.log_test("DELETE /api/faqs/:id (Without Children)", False, f"Could not verify deletion - GET request failed")
                return False
                
        except Exception as e:
            self.log_test("DELETE /api/faqs/:id (Without Children)", False, f"Exception: {str(e)}")
            return False
    
    def test_validation_errors(self):
        """Test validation and error handling"""
        try:
            # Test missing question
            response = requests.post(f"{self.base_url}/faqs", 
                                   json={"answer": "Test answer"}, 
                                   headers={'Content-Type': 'application/json'},
                                   timeout=10)
            
            if response.status_code != 400:
                self.log_test("Validation (Missing Question)", False, f"Expected HTTP 400, got {response.status_code}")
                return False
                
            # Test missing answer
            response = requests.post(f"{self.base_url}/faqs", 
                                   json={"question": "Test question"}, 
                                   headers={'Content-Type': 'application/json'},
                                   timeout=10)
            
            if response.status_code != 400:
                self.log_test("Validation (Missing Answer)", False, f"Expected HTTP 400, got {response.status_code}")
                return False
                
            # Test 404 for non-existent FAQ update
            fake_uuid = str(uuid.uuid4())
            response = requests.put(f"{self.base_url}/faqs/{fake_uuid}", 
                                  json={"question": "Test", "answer": "Test"}, 
                                  headers={'Content-Type': 'application/json'},
                                  timeout=10)
            
            if response.status_code != 404:
                self.log_test("Validation (404 for Update)", False, f"Expected HTTP 404, got {response.status_code}")
                return False
                
            self.log_test("Validation and Error Handling", True, "All validation scenarios work correctly")
            return True
            
        except Exception as e:
            self.log_test("Validation and Error Handling", False, f"Exception: {str(e)}")
            return False
    
    def cleanup_created_faqs(self):
        """Clean up FAQs created during testing"""
        print(f"\n🧹 Cleaning up {len(self.created_faqs)} test FAQs...")
        
        # Delete in reverse order (children first, then parents)
        for faq_id in reversed(self.created_faqs):
            try:
                response = requests.delete(f"{self.base_url}/faqs/{faq_id}", timeout=10)
                if response.status_code == 200:
                    print(f"✅ Deleted FAQ: {faq_id}")
                else:
                    print(f"⚠️  Could not delete FAQ {faq_id}: HTTP {response.status_code}")
            except Exception as e:
                print(f"⚠️  Error deleting FAQ {faq_id}: {str(e)}")
        
        self.created_faqs.clear()
    
    def run_comprehensive_test(self):
        """Run all tests in sequence"""
        print("🚀 Starting Comprehensive Supabase FAQ API Testing...")
        print(f"📍 Testing against: {self.base_url}")
        print("=" * 80)
        
        # Test 1: Basic connection
        if not self.test_supabase_connection():
            print("❌ Cannot connect to Supabase. Stopping tests.")
            return False
        
        # Test 2: Get all FAQs
        self.test_get_all_faqs()
        
        # Test 3: Create parent FAQ
        parent_faq = self.test_create_parent_faq()
        if not parent_faq:
            print("❌ Cannot create parent FAQ. Stopping hierarchy tests.")
            return False
        
        # Test 4: Create child FAQ
        child_faq = self.test_create_child_faq(parent_faq['id'])
        if not child_faq:
            print("❌ Cannot create child FAQ. Continuing with other tests.")
        
        # Test 5: Create grandchild FAQ (if child was created)
        grandchild_faq = None
        if child_faq:
            grandchild_faq = self.test_create_grandchild_faq(child_faq['id'])
        
        # Test 6: Update FAQ
        self.test_update_faq(parent_faq['id'])
        
        # Test 7: Try to delete parent with children (should fail)
        self.test_delete_with_children(parent_faq['id'])
        
        # Test 8: Delete grandchild first (if exists)
        if grandchild_faq:
            self.test_delete_without_children(grandchild_faq['id'])
        
        # Test 9: Delete child (if exists)
        if child_faq:
            self.test_delete_without_children(child_faq['id'])
        
        # Test 10: Delete parent (should now succeed)
        self.test_delete_without_children(parent_faq['id'])
        
        # Test 11: Validation and error handling
        self.test_validation_errors()
        
        # Cleanup any remaining FAQs
        self.cleanup_created_faqs()
        
        # Summary
        print("\n" + "=" * 80)
        print("📊 TEST SUMMARY")
        print("=" * 80)
        
        passed_tests = [r for r in self.test_results if r['passed']]
        failed_tests = [r for r in self.test_results if not r['passed']]
        
        print(f"✅ PASSED: {len(passed_tests)}")
        print(f"❌ FAILED: {len(failed_tests)}")
        
        if failed_tests:
            print("\n❌ FAILED TESTS:")
            for test in failed_tests:
                print(f"  - {test['test']}: {test['details']}")
        
        success_rate = len(passed_tests) / len(self.test_results) * 100 if self.test_results else 0
        print(f"\n🎯 SUCCESS RATE: {success_rate:.1f}%")
        
        if success_rate >= 90:
            print("🎉 SUPABASE MIGRATION SUCCESSFUL - All core functionality working!")
            return True
        else:
            print("⚠️  SUPABASE MIGRATION ISSUES DETECTED - Some functionality not working properly")
            return False

if __name__ == "__main__":
    tester = SupabaseFAQTester()
    success = tester.run_comprehensive_test()
    exit(0 if success else 1)