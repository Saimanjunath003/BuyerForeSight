import anthropic
import json
import re
from typing import Optional

client = anthropic.Anthropic()

EMPLOYEE_CONTEXT_TEMPLATE = """
Available employees for assignment:
{employees}
"""

ANALYSIS_PROMPT = """You are an AI ticket routing and analysis system for a company's internal helpdesk.

Analyze the incoming support ticket and return a structured JSON response.

Company departments: Engineering, DevOps, Finance, HR, IT, Product, Marketing, Legal

Available employees:
{employee_list}

Ticket Information:
Title: {title}
Description: {description}
Submitter: {submitter_name} ({submitter_email})

You must return ONLY a valid JSON object with exactly these fields:
{{
  "category": "<one of: Billing, Bug, Access, HR, Server, DB, Feature, Other>",
  "ai_summary": "<2-3 sentence summary of the issue>",
  "severity": "<one of: Critical, High, Medium, Low>",
  "sentiment": "<one of: Frustrated, Neutral, Polite>",
  "resolution_path": "<one of: auto-resolve, assign>",
  "suggested_department": "<department name or null>",
  "suggested_employee_id": <employee id number or null>,
  "suggested_employee_name": "<employee name or null>",
  "confidence_score": <number between 0 and 100>,
  "estimated_resolution_hours": <number>,
  "auto_response": "<if resolution_path is auto-resolve, provide a professional, specific, helpful response to this ticket. Otherwise null>"
}}

Routing rules:
- Database issues → Engineering (Critical priority bump)
- Server down → Engineering/DevOps (Critical priority bump)  
- Payroll/salary/reimbursement → Finance
- Leave/HR policy/onboarding → HR
- Access permissions/account lock → IT (High priority)
- Product bug/feature request → Product or Engineering
- Marketing/content → Marketing
- Legal/compliance → Legal (High priority)

Auto-resolve if: password reset instructions, leave application process, HR policies, FAQs about tools, status updates visible in system, simple billing clarifications.
Assign to human if: actual technical issues, bugs, access problems, complex billing disputes, legal matters.

For assignee suggestion, consider skill match to the ticket type.
Return ONLY the JSON, no markdown, no explanation."""


def parse_ai_response(text: str) -> dict:
    """Extract JSON from AI response, handling potential markdown wrapping."""
    text = text.strip()
    # Remove markdown code blocks if present
    text = re.sub(r'^```(?:json)?\s*', '', text)
    text = re.sub(r'\s*```$', '', text)
    return json.loads(text)


def analyze_ticket(title: str, description: str, submitter_name: str, submitter_email: str, employees: list) -> dict:
    """Analyze a ticket using Claude AI and return structured output."""
    
    # Format employee list for prompt
    emp_list = []
    for emp in employees:
        if emp.get('availability_status') != 'On Leave' and emp.get('is_active', True):
            skills = ', '.join(emp.get('skill_tags', []))
            load = emp.get('open_ticket_count', 0)
            emp_list.append(
                f"ID:{emp['id']} | {emp['name']} | {emp['department']} | {emp['role']} | Skills: {skills} | Load: {load} open tickets | Status: {emp.get('availability_status', 'Available')}"
            )
    
    employee_list = '\n'.join(emp_list) if emp_list else "No employees available"
    
    prompt = ANALYSIS_PROMPT.format(
        title=title,
        description=description,
        submitter_name=submitter_name,
        submitter_email=submitter_email,
        employee_list=employee_list
    )
    
    message = client.messages.create(
        model="claude-sonnet-4-20250514",
        max_tokens=1000,
        messages=[{"role": "user", "content": prompt}]
    )
    
    response_text = message.content[0].text
    result = parse_ai_response(response_text)
    
    # Validate and set defaults
    valid_categories = ["Billing", "Bug", "Access", "HR", "Server", "DB", "Feature", "Other"]
    valid_severities = ["Critical", "High", "Medium", "Low"]
    valid_sentiments = ["Frustrated", "Neutral", "Polite"]
    valid_paths = ["auto-resolve", "assign"]
    
    if result.get("category") not in valid_categories:
        result["category"] = "Other"
    if result.get("severity") not in valid_severities:
        result["severity"] = "Medium"
    if result.get("sentiment") not in valid_sentiments:
        result["sentiment"] = "Neutral"
    if result.get("resolution_path") not in valid_paths:
        result["resolution_path"] = "assign"
    if not isinstance(result.get("confidence_score"), (int, float)):
        result["confidence_score"] = 75.0
    if not isinstance(result.get("estimated_resolution_hours"), (int, float)):
        result["estimated_resolution_hours"] = 4.0
    
    return result
