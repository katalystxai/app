#!/usr/bin/env python3
"""
Simplified FAQ Management API Backend Testing
"""

import requests
import json
import time
from datetime import datetime

BASE_URL = "https://supabase-keys-4.preview.emergentagent.com/api"
HEADERS = {"Content-Type": "application/json"}

def log(message, level="INFO"):
    timestamp = datetime.now().strftime("%H:%M:%S")
    print(f"[{timestamp}] {level}: {message}")

def test_api():
    log("=" * 60)
    log("STARTING FAQ MANAGEMENT API BACKEND TESTS")
    log("=" * 60)
    
    results = {}
    
    # Test 1: GET all FAQs
    log("1. Testing GET /api/faqs")
    try:
        response = requests.get(f"{BASE_URL}/faqs", headers=HEADERS, timeout=10)
        if response.status_code == 200 and response.json().get("success"):
            log("✅ GET /api/faqs - PASS")
            results["get_faqs"] = True
        else:
            log(f"❌ GET /api/faqs - FAIL: {response.status_code} - {response.text}")
            results["get_faqs"] = False
    except Exception as e:
        log(f"❌ GET /api/faqs - ERROR: {e}")
        results["get_faqs"] = False
    
    # Test 2: Create parent FAQ
    log("2. Testing POST /api/faqs (parent)")
    try:
        parent_data = {
            "question": "What is our company mission?",
            "answer": "To provide excellent service and innovation.",
            "parentId": None
        }
        response = requests.post(f"{BASE_URL}/faqs", headers=HEADERS, json=parent_data, timeout=10)
        if response.status_code == 200 and response.json().get("success"):
            parent_id = response.json()["faq"]["id"]
            log(f"✅ Create parent FAQ - PASS (ID: {parent_id})")
            results["create_parent"] = True
        else:
            log(f"❌ Create parent FAQ - FAIL: {response.status_code} - {response.text}")
            results["create_parent"] = False
            parent_id = None
    except Exception as e:
        log(f"❌ Create parent FAQ - ERROR: {e}")
        results["create_parent"] = False
        parent_id = None
    
    # Test 3: Create child FAQ
    child_id = None
    if parent_id:
        log("3. Testing POST /api/faqs (child)")
        try:
            child_data = {
                "question": "How do we achieve this mission?",
                "answer": "Through teamwork and customer focus.",
                "parentId": parent_id
            }
            response = requests.post(f"{BASE_URL}/faqs", headers=HEADERS, json=child_data, timeout=10)
            if response.status_code == 200 and response.json().get("success"):
                child_id = response.json()["faq"]["id"]
                log(f"✅ Create child FAQ - PASS (ID: {child_id})")
                results["create_child"] = True
            else:
                log(f"❌ Create child FAQ - FAIL: {response.status_code} - {response.text}")
                results["create_child"] = False
        except Exception as e:
            log(f"❌ Create child FAQ - ERROR: {e}")
            results["create_child"] = False
    else:
        log("3. Skipping child FAQ test (no parent)")
        results["create_child"] = False
    
    # Test 4: Update FAQ
    if parent_id:
        log("4. Testing PUT /api/faqs/:id")
        try:
            update_data = {
                "question": "What is our updated company mission?",
                "answer": "To lead through innovation and excellence."
            }
            response = requests.put(f"{BASE_URL}/faqs/{parent_id}", headers=HEADERS, json=update_data, timeout=10)
            if response.status_code == 200 and response.json().get("success"):
                log("✅ Update FAQ - PASS")
                results["update_faq"] = True
            else:
                log(f"❌ Update FAQ - FAIL: {response.status_code} - {response.text}")
                results["update_faq"] = False
        except Exception as e:
            log(f"❌ Update FAQ - ERROR: {e}")
            results["update_faq"] = False
    else:
        log("4. Skipping update test (no parent)")
        results["update_faq"] = False
    
    # Test 5: Delete FAQ with children (should fail)
    if parent_id and child_id:
        log("5. Testing DELETE /api/faqs/:id (with children - should fail)")
        try:
            response = requests.delete(f"{BASE_URL}/faqs/{parent_id}", headers=HEADERS, timeout=10)
            if response.status_code == 400:
                data = response.json()
                if "Cannot delete FAQ with sub-questions" in data.get("error", ""):
                    log("✅ Delete FAQ with children correctly failed - PASS")
                    results["delete_with_children"] = True
                else:
                    log(f"❌ Delete FAQ with children - Wrong error: {data}")
                    results["delete_with_children"] = False
            else:
                log(f"❌ Delete FAQ with children should fail but got: {response.status_code}")
                results["delete_with_children"] = False
        except Exception as e:
            log(f"❌ Delete FAQ with children - ERROR: {e}")
            results["delete_with_children"] = False
    else:
        log("5. Skipping delete with children test")
        results["delete_with_children"] = False
    
    # Test 6: Validation errors
    log("6. Testing validation errors")
    try:
        # Missing question
        response = requests.post(f"{BASE_URL}/faqs", headers=HEADERS, json={"answer": "Test"}, timeout=10)
        validation1 = response.status_code == 400 and "Question and answer are required" in response.json().get("error", "")
        
        # Missing answer  
        response = requests.post(f"{BASE_URL}/faqs", headers=HEADERS, json={"question": "Test"}, timeout=10)
        validation2 = response.status_code == 400 and "Question and answer are required" in response.json().get("error", "")
        
        if validation1 and validation2:
            log("✅ Validation errors - PASS")
            results["validation"] = True
        else:
            log(f"❌ Validation errors - FAIL (v1: {validation1}, v2: {validation2})")
            results["validation"] = False
    except Exception as e:
        log(f"❌ Validation errors - ERROR: {e}")
        results["validation"] = False
    
    # Cleanup
    log("7. Cleaning up test data")
    if child_id:
        try:
            requests.delete(f"{BASE_URL}/faqs/{child_id}", headers=HEADERS, timeout=10)
            log(f"Cleaned up child FAQ: {child_id}")
        except:
            pass
    
    if parent_id:
        try:
            requests.delete(f"{BASE_URL}/faqs/{parent_id}", headers=HEADERS, timeout=10)
            log(f"Cleaned up parent FAQ: {parent_id}")
        except:
            pass
    
    # Summary
    log("=" * 60)
    log("TEST RESULTS SUMMARY")
    log("=" * 60)
    
    passed = sum(results.values())
    total = len(results)
    
    for test_name, result in results.items():
        status = "✅ PASS" if result else "❌ FAIL"
        log(f"{test_name}: {status}")
    
    log("=" * 60)
    log(f"OVERALL: {passed}/{total} tests passed")
    
    if passed == total:
        log("🎉 ALL TESTS PASSED! FAQ Management API is working correctly.")
        return True
    else:
        log(f"⚠️  {total - passed} tests failed.")
        return False

if __name__ == "__main__":
    success = test_api()
    exit(0 if success else 1)