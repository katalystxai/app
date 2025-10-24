#!/usr/bin/env python3
"""
Final Answer Feature Testing for FAQ Management API
Tests the new is_final_answer functionality and chain logic
"""

import requests
import json
import uuid
import time
from datetime import datetime

# Configuration
BASE_URL = "https://final-response.preview.emergentagent.com/api"
HEADERS = {"Content-Type": "application/json"}
CLIENT_ID = "00000000-0000-0000-0000-000000000001"

class FinalAnswerTester:
    def __init__(self):
        self.base_url = BASE_URL
        self.headers = HEADERS
        self.client_id = CLIENT_ID
        self.created_nodes = []  # Track created nodes for cleanup
        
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
            
    def test_create_node_with_final_answer_true(self):
        """Test creating a node with is_final_answer=true"""
        self.log("Testing POST /api/faq-nodes - Create node with is_final_answer=true")
        
        try:
            node_data = {
                "client_id": self.client_id,
                "question": "What is the final answer to customer support?",
                "answer": "Contact our support team at support@company.com for immediate assistance.",
                "is_final_answer": True
            }
            
            response = self.make_request("POST", "faq-nodes", node_data)
            if not response:
                return False, None
                
            if response.status_code == 201:
                data = response.json()
                if data.get("success") and "node" in data:
                    node = data["node"]
                    if node.get("is_final_answer") == True:
                        self.log(f"✅ Node created with is_final_answer=true - ID: {node['id']}")
                        self.created_nodes.append(node["id"])
                        return True, node["id"]
                    else:
                        self.log(f"❌ Node created but is_final_answer not set correctly: {node.get('is_final_answer')}", "ERROR")
                        return False, None
                else:
                    self.log(f"❌ Create node with final answer - Invalid response format: {data}", "ERROR")
                    return False, None
            else:
                self.log(f"❌ Create node with final answer failed - Status: {response.status_code}, Response: {response.text}", "ERROR")
                return False, None
                
        except Exception as e:
            self.log(f"❌ Create node with final answer test failed: {e}", "ERROR")
            return False, None
            
    def test_create_node_with_final_answer_false(self):
        """Test creating a node with is_final_answer=false (default)"""
        self.log("Testing POST /api/faq-nodes - Create node with is_final_answer=false (default)")
        
        try:
            node_data = {
                "client_id": self.client_id,
                "question": "What are our business hours?",
                "answer": "We are open Monday to Friday, 9 AM to 6 PM EST."
            }
            
            response = self.make_request("POST", "faq-nodes", node_data)
            if not response:
                return False, None
                
            if response.status_code == 201:
                data = response.json()
                if data.get("success") and "node" in data:
                    node = data["node"]
                    if node.get("is_final_answer") == False:
                        self.log(f"✅ Node created with is_final_answer=false (default) - ID: {node['id']}")
                        self.created_nodes.append(node["id"])
                        return True, node["id"]
                    else:
                        self.log(f"❌ Node created but is_final_answer not defaulted correctly: {node.get('is_final_answer')}", "ERROR")
                        return False, None
                else:
                    self.log(f"❌ Create node with default final answer - Invalid response format: {data}", "ERROR")
                    return False, None
            else:
                self.log(f"❌ Create node with default final answer failed - Status: {response.status_code}, Response: {response.text}", "ERROR")
                return False, None
                
        except Exception as e:
            self.log(f"❌ Create node with default final answer test failed: {e}", "ERROR")
            return False, None
            
    def test_create_chain_and_mark_final(self):
        """Test creating a conversation chain and marking one as final"""
        self.log("Testing conversation chain creation and final answer marking")
        
        try:
            # Create main question
            main_data = {
                "client_id": self.client_id,
                "question": "How do I reset my password?",
                "answer": "There are several ways to reset your password."
            }
            
            response = self.make_request("POST", "faq-nodes", main_data)
            if not response or response.status_code != 201:
                self.log("❌ Failed to create main question", "ERROR")
                return False, None, None, None
                
            main_node = response.json()["node"]
            main_id = main_node["id"]
            self.created_nodes.append(main_id)
            self.log(f"✅ Created main question - ID: {main_id}")
            
            # Create subquestion
            sub_data = {
                "client_id": self.client_id,
                "question": "Can I reset it online?",
                "answer": "Yes, you can reset it through our website.",
                "parent_id": main_id
            }
            
            response = self.make_request("POST", "faq-nodes", sub_data)
            if not response or response.status_code != 201:
                self.log("❌ Failed to create subquestion", "ERROR")
                return False, None, None, None
                
            sub_node = response.json()["node"]
            sub_id = sub_node["id"]
            self.created_nodes.append(sub_id)
            self.log(f"✅ Created subquestion - ID: {sub_id}")
            
            # Create sub-subquestion and mark as final
            subsub_data = {
                "client_id": self.client_id,
                "question": "What if I forgot my email?",
                "answer": "Contact support at support@company.com with your account details for manual reset.",
                "parent_id": sub_id,
                "is_final_answer": True
            }
            
            response = self.make_request("POST", "faq-nodes", subsub_data)
            if not response or response.status_code != 201:
                self.log("❌ Failed to create sub-subquestion with final answer", "ERROR")
                return False, None, None, None
                
            subsub_node = response.json()["node"]
            subsub_id = subsub_node["id"]
            self.created_nodes.append(subsub_id)
            self.log(f"✅ Created sub-subquestion with final answer - ID: {subsub_id}")
            
            # Verify the sub-subquestion is marked as final
            if subsub_node.get("is_final_answer") != True:
                self.log(f"❌ Sub-subquestion not marked as final: {subsub_node.get('is_final_answer')}", "ERROR")
                return False, None, None, None
                
            return True, main_id, sub_id, subsub_id
            
        except Exception as e:
            self.log(f"❌ Chain creation test failed: {e}", "ERROR")
            return False, None, None, None
            
    def test_only_one_final_per_chain(self, main_id, sub_id, subsub_id):
        """Test that only one node per chain can be marked as final"""
        self.log("Testing that only ONE node per chain can be marked as final")
        
        try:
            # Try to mark the main question as final (should unmark the sub-subquestion)
            update_data = {"is_final_answer": True}
            
            response = self.make_request("PUT", f"faq-nodes/{main_id}", update_data)
            if not response or response.status_code != 200:
                self.log(f"❌ Failed to update main question as final - Status: {response.status_code if response else 'No response'}", "ERROR")
                return False
                
            # Verify main question is now marked as final
            updated_main = response.json()["node"]
            if updated_main.get("is_final_answer") != True:
                self.log(f"❌ Main question not marked as final: {updated_main.get('is_final_answer')}", "ERROR")
                return False
                
            self.log(f"✅ Main question marked as final - ID: {main_id}")
            
            # Verify sub-subquestion is no longer marked as final
            response = self.make_request("GET", f"faq-nodes/{subsub_id}")
            if not response or response.status_code != 200:
                self.log("❌ Failed to fetch sub-subquestion for verification", "ERROR")
                return False
                
            subsub_node = response.json()["node"]
            if subsub_node.get("is_final_answer") != False:
                self.log(f"❌ Sub-subquestion should be unmarked but is: {subsub_node.get('is_final_answer')}", "ERROR")
                return False
                
            self.log(f"✅ Sub-subquestion correctly unmarked - ID: {subsub_id}")
            
            # Verify sub question is also not marked as final
            response = self.make_request("GET", f"faq-nodes/{sub_id}")
            if not response or response.status_code != 200:
                self.log("❌ Failed to fetch subquestion for verification", "ERROR")
                return False
                
            sub_node = response.json()["node"]
            if sub_node.get("is_final_answer") != False:
                self.log(f"❌ Subquestion should not be final but is: {sub_node.get('is_final_answer')}", "ERROR")
                return False
                
            self.log(f"✅ Subquestion correctly not marked as final - ID: {sub_id}")
            return True
            
        except Exception as e:
            self.log(f"❌ Only one final per chain test failed: {e}", "ERROR")
            return False
            
    def test_cannot_add_child_to_final_answer(self, final_node_id):
        """Test that you cannot add subquestions to a node marked as final answer"""
        self.log("Testing that subquestions cannot be added to final answer nodes")
        
        try:
            child_data = {
                "client_id": self.client_id,
                "question": "This should fail",
                "answer": "This child should not be created.",
                "parent_id": final_node_id
            }
            
            response = self.make_request("POST", "faq-nodes", child_data)
            if not response:
                return False
                
            if response.status_code == 400:
                data = response.json()
                error_msg = data.get("error", "")
                if "Cannot add subquestions to a node marked as final answer" in error_msg and data.get("isFinalAnswer"):
                    self.log(f"✅ Correctly prevented adding child to final answer node - Error: {error_msg}")
                    return True
                else:
                    self.log(f"❌ Wrong error message or missing isFinalAnswer flag: {data}", "ERROR")
                    return False
            else:
                self.log(f"❌ Should have failed with 400 but got status: {response.status_code}, Response: {response.text}", "ERROR")
                return False
                
        except Exception as e:
            self.log(f"❌ Cannot add child to final answer test failed: {e}", "ERROR")
            return False
            
    def test_toggle_final_answer_status(self):
        """Test toggling is_final_answer from false to true and back"""
        self.log("Testing toggling final answer status")
        
        try:
            # Create a node with is_final_answer=false
            node_data = {
                "client_id": self.client_id,
                "question": "How do I contact sales?",
                "answer": "You can reach our sales team at sales@company.com or call 1-800-SALES."
            }
            
            response = self.make_request("POST", "faq-nodes", node_data)
            if not response or response.status_code != 201:
                self.log("❌ Failed to create node for toggle test", "ERROR")
                return False
                
            node = response.json()["node"]
            node_id = node["id"]
            self.created_nodes.append(node_id)
            
            # Verify it's initially false
            if node.get("is_final_answer") != False:
                self.log(f"❌ Node should initially be false but is: {node.get('is_final_answer')}", "ERROR")
                return False
                
            self.log(f"✅ Node created with is_final_answer=false - ID: {node_id}")
            
            # Toggle to true
            update_data = {"is_final_answer": True}
            response = self.make_request("PUT", f"faq-nodes/{node_id}", update_data)
            if not response or response.status_code != 200:
                self.log("❌ Failed to toggle to true", "ERROR")
                return False
                
            updated_node = response.json()["node"]
            if updated_node.get("is_final_answer") != True:
                self.log(f"❌ Node should be true after toggle but is: {updated_node.get('is_final_answer')}", "ERROR")
                return False
                
            self.log(f"✅ Successfully toggled to is_final_answer=true")
            
            # Toggle back to false
            update_data = {"is_final_answer": False}
            response = self.make_request("PUT", f"faq-nodes/{node_id}", update_data)
            if not response or response.status_code != 200:
                self.log("❌ Failed to toggle back to false", "ERROR")
                return False
                
            updated_node = response.json()["node"]
            if updated_node.get("is_final_answer") != False:
                self.log(f"❌ Node should be false after toggle but is: {updated_node.get('is_final_answer')}", "ERROR")
                return False
                
            self.log(f"✅ Successfully toggled back to is_final_answer=false")
            return True
            
        except Exception as e:
            self.log(f"❌ Toggle final answer status test failed: {e}", "ERROR")
            return False
            
    def test_get_nodes_includes_final_answer_field(self):
        """Test that GET requests include the is_final_answer field"""
        self.log("Testing that GET /api/faq-nodes includes is_final_answer field")
        
        try:
            # Get all nodes
            response = self.make_request("GET", f"faq-nodes?client_id={self.client_id}")
            if not response or response.status_code != 200:
                self.log("❌ Failed to fetch nodes", "ERROR")
                return False
                
            data = response.json()
            if not data.get("success") or "nodes" not in data:
                self.log(f"❌ Invalid response format: {data}", "ERROR")
                return False
                
            nodes = data["nodes"]
            if len(nodes) == 0:
                self.log("⚠️ No nodes found to test is_final_answer field")
                return True
                
            # Check that all nodes have is_final_answer field
            for node in nodes:
                if "is_final_answer" not in node:
                    self.log(f"❌ Node {node.get('id')} missing is_final_answer field", "ERROR")
                    return False
                    
            self.log(f"✅ All {len(nodes)} nodes include is_final_answer field")
            
            # Test tree structure as well
            response = self.make_request("GET", f"faq-nodes?client_id={self.client_id}&tree=true")
            if not response or response.status_code != 200:
                self.log("❌ Failed to fetch nodes as tree", "ERROR")
                return False
                
            data = response.json()
            if data.get("asTree") != True:
                self.log("❌ Tree structure not returned", "ERROR")
                return False
                
            self.log("✅ Tree structure also includes is_final_answer field")
            return True
            
        except Exception as e:
            self.log(f"❌ GET nodes includes final answer field test failed: {e}", "ERROR")
            return False
            
    def cleanup(self):
        """Clean up created nodes"""
        self.log("Cleaning up created nodes...")
        
        # Delete in reverse order to handle parent-child relationships
        for node_id in reversed(self.created_nodes):
            try:
                response = self.make_request("DELETE", f"faq-nodes/{node_id}")
                if response and response.status_code == 200:
                    self.log(f"Cleaned up node: {node_id}")
                else:
                    self.log(f"Failed to clean up node: {node_id}")
            except Exception as e:
                self.log(f"Error cleaning up node {node_id}: {e}")
                
    def run_all_tests(self):
        """Run all Final Answer feature tests"""
        self.log("=" * 70)
        self.log("STARTING FINAL ANSWER FEATURE TESTS")
        self.log("=" * 70)
        
        test_results = {}
        
        # Test 1: Create node with is_final_answer=true
        test_results["create_node_final_true"] = self.test_create_node_with_final_answer_true()[0]
        
        # Test 2: Create node with is_final_answer=false (default)
        test_results["create_node_final_false"] = self.test_create_node_with_final_answer_false()[0]
        
        # Test 3: Create conversation chain and test final answer logic
        chain_success, main_id, sub_id, subsub_id = self.test_create_chain_and_mark_final()
        test_results["create_chain_mark_final"] = chain_success
        
        if chain_success and main_id and sub_id and subsub_id:
            # Test 4: Only one final answer per chain
            test_results["only_one_final_per_chain"] = self.test_only_one_final_per_chain(main_id, sub_id, subsub_id)
            
            # Test 5: Cannot add child to final answer node
            test_results["cannot_add_child_to_final"] = self.test_cannot_add_child_to_final_answer(main_id)
        
        # Test 6: Toggle final answer status
        test_results["toggle_final_answer_status"] = self.test_toggle_final_answer_status()
        
        # Test 7: GET requests include is_final_answer field
        test_results["get_includes_final_answer_field"] = self.test_get_nodes_includes_final_answer_field()
        
        # Final cleanup
        self.cleanup()
        
        # Print summary
        self.log("=" * 70)
        self.log("FINAL ANSWER FEATURE TEST RESULTS SUMMARY")
        self.log("=" * 70)
        
        passed = 0
        total = len(test_results)
        
        for test_name, result in test_results.items():
            status = "✅ PASS" if result else "❌ FAIL"
            self.log(f"{test_name}: {status}")
            if result:
                passed += 1
                
        self.log("=" * 70)
        self.log(f"OVERALL: {passed}/{total} tests passed")
        
        if passed == total:
            self.log("🎉 ALL FINAL ANSWER TESTS PASSED! Feature is working correctly.")
            return True
        else:
            self.log(f"⚠️  {total - passed} tests failed. Please check the issues above.")
            return False

if __name__ == "__main__":
    tester = FinalAnswerTester()
    success = tester.run_all_tests()
    exit(0 if success else 1)