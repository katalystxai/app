#!/usr/bin/env python3
"""
FAQ Management API Backend Testing
Tests all CRUD operations and hierarchical structure functionality
"""

import requests
import json
import uuid
import time
from datetime import datetime

# Configuration
BASE_URL = "https://supabase-keys-4.preview.emergentagent.com/api"
HEADERS = {"Content-Type": "application/json"}

class FAQAPITester:
    def __init__(self):
        self.base_url = BASE_URL
        self.headers = HEADERS
        self.created_faqs = []  # Track created FAQs for cleanup
        
    def log(self, message, level="INFO"):
        """Log test messages with timestamp"""
        timestamp = datetime.now().strftime("%H:%M:%S")
        print(f"[{timestamp}] {level}: {message}")
        
    def make_request(self, method, endpoint, data=None):
        """Make HTTP request with error handling"""
        url = f"{self.base_url}/{endpoint}"
        try:
            if method == "GET":
                response = requests.get(url, headers=self.headers, timeout=10)
            elif method == "POST":
                response = requests.post(url, headers=self.headers, json=data, timeout=10)
            elif method == "PUT":
                response = requests.put(url, headers=self.headers, json=data, timeout=10)
            elif method == "DELETE":
                response = requests.delete(url, headers=self.headers, timeout=10)
            else:
                raise ValueError(f"Unsupported method: {method}")
                
            return response
        except requests.exceptions.RequestException as e:
            self.log(f"Request failed: {e}", "ERROR")
            return None
            
    def test_get_all_faqs(self):
        """Test GET /api/faqs - Fetch all FAQs"""
        self.log("Testing GET /api/faqs - Fetch all FAQs")
        
        try:
            response = self.make_request("GET", "faqs")
            if not response:
                return False
                
            if response.status_code == 200:
                data = response.json()
                if data.get("success") and "faqs" in data:
                    self.log(f"✅ GET /api/faqs successful - Found {len(data['faqs'])} FAQs")
                    return True
                else:
                    self.log(f"❌ GET /api/faqs - Invalid response format: {data}", "ERROR")
                    return False
            else:
                self.log(f"❌ GET /api/faqs failed - Status: {response.status_code}, Response: {response.text}", "ERROR")
                return False
                
        except Exception as e:
            self.log(f"❌ GET /api/faqs test failed: {e}", "ERROR")
            return False
            
    def test_create_parent_faq(self):
        """Test POST /api/faqs - Create parent FAQ"""
        self.log("Testing POST /api/faqs - Create parent FAQ")
        
        try:
            faq_data = {
                "question": "What is our company's mission?",
                "answer": "Our mission is to provide excellent customer service and innovative solutions.",
                "parentId": None
            }
            
            response = self.make_request("POST", "faqs", faq_data)
            if not response:
                return False, None
                
            if response.status_code == 200:
                data = response.json()
                if data.get("success") and "faq" in data:
                    faq = data["faq"]
                    # Validate UUID format
                    try:
                        uuid.UUID(faq["id"])
                        self.log(f"✅ Parent FAQ created successfully - ID: {faq['id']}")
                        self.created_faqs.append(faq["id"])
                        return True, faq["id"]
                    except ValueError:
                        self.log(f"❌ Invalid UUID format for FAQ ID: {faq['id']}", "ERROR")
                        return False, None
                else:
                    self.log(f"❌ Create parent FAQ - Invalid response format: {data}", "ERROR")
                    return False, None
            else:
                self.log(f"❌ Create parent FAQ failed - Status: {response.status_code}, Response: {response.text}", "ERROR")
                return False, None
                
        except Exception as e:
            self.log(f"❌ Create parent FAQ test failed: {e}", "ERROR")
            return False, None
            
    def test_create_child_faq(self, parent_id):
        """Test POST /api/faqs - Create child FAQ"""
        self.log(f"Testing POST /api/faqs - Create child FAQ with parent: {parent_id}")
        
        try:
            faq_data = {
                "question": "How do we achieve this mission?",
                "answer": "Through continuous innovation, customer feedback, and team collaboration.",
                "parentId": parent_id
            }
            
            response = self.make_request("POST", "faqs", faq_data)
            if not response:
                return False, None
                
            if response.status_code == 200:
                data = response.json()
                if data.get("success") and "faq" in data:
                    faq = data["faq"]
                    if faq["parentId"] == parent_id:
                        self.log(f"✅ Child FAQ created successfully - ID: {faq['id']}, Parent: {parent_id}")
                        self.created_faqs.append(faq["id"])
                        return True, faq["id"]
                    else:
                        self.log(f"❌ Child FAQ parent mismatch - Expected: {parent_id}, Got: {faq['parentId']}", "ERROR")
                        return False, None
                else:
                    self.log(f"❌ Create child FAQ - Invalid response format: {data}", "ERROR")
                    return False, None
            else:
                self.log(f"❌ Create child FAQ failed - Status: {response.status_code}, Response: {response.text}", "ERROR")
                return False, None
                
        except Exception as e:
            self.log(f"❌ Create child FAQ test failed: {e}", "ERROR")
            return False, None
            
    def test_create_nested_child_faq(self, parent_id):
        """Test POST /api/faqs - Create nested child FAQ (sub-question of sub-question)"""
        self.log(f"Testing POST /api/faqs - Create nested child FAQ with parent: {parent_id}")
        
        try:
            faq_data = {
                "question": "What specific tools do we use for innovation?",
                "answer": "We use agile methodologies, design thinking, and customer journey mapping.",
                "parentId": parent_id
            }
            
            response = self.make_request("POST", "faqs", faq_data)
            if not response:
                return False, None
                
            if response.status_code == 200:
                data = response.json()
                if data.get("success") and "faq" in data:
                    faq = data["faq"]
                    self.log(f"✅ Nested child FAQ created successfully - ID: {faq['id']}, Parent: {parent_id}")
                    self.created_faqs.append(faq["id"])
                    return True, faq["id"]
                else:
                    self.log(f"❌ Create nested child FAQ - Invalid response format: {data}", "ERROR")
                    return False, None
            else:
                self.log(f"❌ Create nested child FAQ failed - Status: {response.status_code}, Response: {response.text}", "ERROR")
                return False, None
                
        except Exception as e:
            self.log(f"❌ Create nested child FAQ test failed: {e}", "ERROR")
            return False, None
            
    def test_update_faq(self, faq_id):
        """Test PUT /api/faqs/:id - Update existing FAQ"""
        self.log(f"Testing PUT /api/faqs/{faq_id} - Update FAQ")
        
        try:
            update_data = {
                "question": "What is our updated company mission?",
                "answer": "Our updated mission is to lead the industry through innovation and exceptional customer experiences."
            }
            
            response = self.make_request("PUT", f"faqs/{faq_id}", update_data)
            if not response:
                return False
                
            if response.status_code == 200:
                data = response.json()
                if data.get("success"):
                    self.log(f"✅ FAQ updated successfully - ID: {faq_id}")
                    return True
                else:
                    self.log(f"❌ Update FAQ - Invalid response format: {data}", "ERROR")
                    return False
            else:
                self.log(f"❌ Update FAQ failed - Status: {response.status_code}, Response: {response.text}", "ERROR")
                return False
                
        except Exception as e:
            self.log(f"❌ Update FAQ test failed: {e}", "ERROR")
            return False
            
    def test_delete_faq_with_children(self, parent_id):
        """Test DELETE /api/faqs/:id - Try to delete FAQ with children (should fail)"""
        self.log(f"Testing DELETE /api/faqs/{parent_id} - Delete FAQ with children (should fail)")
        
        try:
            response = self.make_request("DELETE", f"faqs/{parent_id}")
            if not response:
                return False
                
            if response.status_code == 400:
                data = response.json()
                if "Cannot delete FAQ with sub-questions" in data.get("error", "") and data.get("hasChildren"):
                    self.log(f"✅ Delete FAQ with children correctly failed - Error: {data['error']}")
                    return True
                else:
                    self.log(f"❌ Delete FAQ with children - Wrong error message: {data}", "ERROR")
                    return False
            else:
                self.log(f"❌ Delete FAQ with children should have failed but got status: {response.status_code}, Response: {response.text}", "ERROR")
                return False
                
        except Exception as e:
            self.log(f"❌ Delete FAQ with children test failed: {e}", "ERROR")
            return False
            
    def test_delete_child_faq(self, child_id):
        """Test DELETE /api/faqs/:id - Delete child FAQ (should succeed)"""
        self.log(f"Testing DELETE /api/faqs/{child_id} - Delete child FAQ")
        
        try:
            response = self.make_request("DELETE", f"faqs/{child_id}")
            if not response:
                return False
                
            if response.status_code == 200:
                data = response.json()
                if data.get("success"):
                    self.log(f"✅ Child FAQ deleted successfully - ID: {child_id}")
                    if child_id in self.created_faqs:
                        self.created_faqs.remove(child_id)
                    return True
                else:
                    self.log(f"❌ Delete child FAQ - Invalid response format: {data}", "ERROR")
                    return False
            else:
                self.log(f"❌ Delete child FAQ failed - Status: {response.status_code}, Response: {response.text}", "ERROR")
                return False
                
        except Exception as e:
            self.log(f"❌ Delete child FAQ test failed: {e}", "ERROR")
            return False
            
    def test_validation_errors(self):
        """Test validation errors for missing required fields"""
        self.log("Testing validation errors for missing required fields")
        
        try:
            # Test missing question
            invalid_data = {"answer": "Test answer"}
            response = self.make_request("POST", "faqs", invalid_data)
            
            if response and response.status_code == 400:
                data = response.json()
                if "Question and answer are required" in data.get("error", ""):
                    self.log("✅ Validation correctly rejected missing question")
                else:
                    self.log(f"❌ Wrong validation message for missing question: {data}", "ERROR")
                    return False
            else:
                self.log(f"❌ Validation should have rejected missing question - Status: {response.status_code if response else 'No response'}", "ERROR")
                return False
                
            # Test missing answer
            invalid_data = {"question": "Test question"}
            response = self.make_request("POST", "faqs", invalid_data)
            
            if response and response.status_code == 400:
                data = response.json()
                if "Question and answer are required" in data.get("error", ""):
                    self.log("✅ Validation correctly rejected missing answer")
                    return True
                else:
                    self.log(f"❌ Wrong validation message for missing answer: {data}", "ERROR")
                    return False
            else:
                self.log(f"❌ Validation should have rejected missing answer - Status: {response.status_code if response else 'No response'}", "ERROR")
                return False
                
        except Exception as e:
            self.log(f"❌ Validation test failed: {e}", "ERROR")
            return False
            
    def cleanup(self):
        """Clean up created FAQs"""
        self.log("Cleaning up created FAQs...")
        
        # Delete in reverse order to handle parent-child relationships
        for faq_id in reversed(self.created_faqs):
            try:
                response = self.make_request("DELETE", f"faqs/{faq_id}")
                if response and response.status_code == 200:
                    self.log(f"Cleaned up FAQ: {faq_id}")
                else:
                    self.log(f"Failed to clean up FAQ: {faq_id}")
            except Exception as e:
                self.log(f"Error cleaning up FAQ {faq_id}: {e}")
                
    def run_all_tests(self):
        """Run all FAQ API tests"""
        self.log("=" * 60)
        self.log("STARTING FAQ MANAGEMENT API BACKEND TESTS")
        self.log("=" * 60)
        
        test_results = {}
        
        # Test 1: Get all FAQs
        test_results["get_all_faqs"] = self.test_get_all_faqs()
        
        # Test 2: Create parent FAQ
        parent_success, parent_id = self.test_create_parent_faq()
        test_results["create_parent_faq"] = parent_success
        
        if parent_success and parent_id:
            # Test 3: Create child FAQ
            child_success, child_id = self.test_create_child_faq(parent_id)
            test_results["create_child_faq"] = child_success
            
            if child_success and child_id:
                # Test 4: Create nested child FAQ
                nested_success, nested_id = self.test_create_nested_child_faq(child_id)
                test_results["create_nested_child_faq"] = nested_success
                
                # Test 5: Update FAQ
                test_results["update_faq"] = self.test_update_faq(parent_id)
                
                # Test 6: Try to delete parent with children (should fail)
                test_results["delete_faq_with_children"] = self.test_delete_faq_with_children(parent_id)
                
                # Test 7: Delete nested child first
                if nested_success and nested_id:
                    test_results["delete_nested_child"] = self.test_delete_child_faq(nested_id)
                
                # Test 8: Delete child FAQ
                test_results["delete_child_faq"] = self.test_delete_child_faq(child_id)
                
                # Test 9: Now delete parent (should succeed)
                test_results["delete_parent_faq"] = self.test_delete_child_faq(parent_id)
        
        # Test 10: Validation errors
        test_results["validation_errors"] = self.test_validation_errors()
        
        # Final cleanup
        self.cleanup()
        
        # Print summary
        self.log("=" * 60)
        self.log("TEST RESULTS SUMMARY")
        self.log("=" * 60)
        
        passed = 0
        total = len(test_results)
        
        for test_name, result in test_results.items():
            status = "✅ PASS" if result else "❌ FAIL"
            self.log(f"{test_name}: {status}")
            if result:
                passed += 1
                
        self.log("=" * 60)
        self.log(f"OVERALL: {passed}/{total} tests passed")
        
        if passed == total:
            self.log("🎉 ALL TESTS PASSED! FAQ Management API is working correctly.")
            return True
        else:
            self.log(f"⚠️  {total - passed} tests failed. Please check the issues above.")
            return False

if __name__ == "__main__":
    tester = FAQAPITester()
    success = tester.run_all_tests()
    exit(0 if success else 1)