from fastapi import FastAPI, Depends, HTTPException, BackgroundTasks
from fastapi.middleware.cors import CORSMiddleware
from sqlalchemy.orm import Session
from sqlalchemy import func, case
from typing import List, Optional
from datetime import datetime, timedelta
import json

from database import get_db, create_tables, Employee, Ticket, TicketNote, TicketHistory
from schemas import (
    EmployeeCreate, EmployeeUpdate, EmployeeOut,
    TicketCreate, TicketNoteCreate, TicketStatusUpdate, TicketAssignUpdate, TicketFeedback,
    TicketOut, TicketNoteOut, TicketHistoryOut, AnalyticsOut
)
from ai_service import analyze_ticket

app = FastAPI(title="AI Ticketing System", version="1.0.0")

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

@app.on_event("startup")
def startup():
    create_tables()
    seed_employees()

def seed_employees():
    db = next(get_db())
    if db.query(Employee).count() == 0:
        sample_employees = [
            Employee(name="Arjun Sharma", email="arjun@company.com", department="Engineering",
                     role="Senior Backend Engineer", skill_tags=["Python", "Database", "API", "Backend"],
                     availability_status="Available"),
            Employee(name="Priya Nair", email="priya@company.com", department="Engineering",
                     role="Full Stack Developer", skill_tags=["React", "Node.js", "Bug", "Frontend"],
                     availability_status="Available"),
            Employee(name="Rahul Mehta", email="rahul@company.com", department="DevOps",
                     role="DevOps Engineer", skill_tags=["Server", "Infrastructure", "Docker", "CI/CD"],
                     availability_status="Available"),
            Employee(name="Sneha Reddy", email="sneha@company.com", department="IT",
                     role="IT Support Specialist", skill_tags=["Access", "Networking", "Windows", "Troubleshooting"],
                     availability_status="Available"),
            Employee(name="Karan Patel", email="karan@company.com", department="Finance",
                     role="Finance Analyst", skill_tags=["Billing", "Payroll", "Reimbursement", "Accounting"],
                     availability_status="Available"),
            Employee(name="Divya Krishnan", email="divya@company.com", department="HR",
                     role="HR Manager", skill_tags=["HR", "Leave", "Onboarding", "Policy"],
                     availability_status="Available"),
            Employee(name="Aditya Singh", email="aditya@company.com", department="Product",
                     role="Product Manager", skill_tags=["Feature", "Product", "Requirements", "UX"],
                     availability_status="Busy"),
            Employee(name="Meera Joshi", email="meera@company.com", department="Marketing",
                     role="Marketing Lead", skill_tags=["Marketing", "Content", "Branding", "Social Media"],
                     availability_status="Available"),
            Employee(name="Vikram Desai", email="vikram@company.com", department="Legal",
                     role="Legal Counsel", skill_tags=["Legal", "Compliance", "Contracts", "GDPR"],
                     availability_status="Available"),
            Employee(name="Ananya Gupta", email="ananya@company.com", department="Engineering",
                     role="Database Administrator", skill_tags=["Database", "SQL", "Performance", "Data"],
                     availability_status="Available"),
        ]
        db.add_all(sample_employees)
        db.commit()
    db.close()

def get_employee_open_ticket_count(db: Session, employee_id: int) -> int:
    return db.query(Ticket).filter(
        Ticket.assignee_id == employee_id,
        Ticket.status.notin_(["Resolved", "Closed"])
    ).count()

def get_employee_avg_resolution(db: Session, employee_id: int) -> Optional[float]:
    tickets = db.query(Ticket).filter(
        Ticket.assignee_id == employee_id,
        Ticket.resolved_at.isnot(None)
    ).all()
    if not tickets:
        return None
    total_hours = sum(
        (t.resolved_at - t.created_at).total_seconds() / 3600
        for t in tickets if t.resolved_at and t.created_at
    )
    return round(total_hours / len(tickets), 2)

def enrich_employee(emp: Employee, db: Session) -> dict:
    d = {c.name: getattr(emp, c.name) for c in emp.__table__.columns}
    d["open_ticket_count"] = get_employee_open_ticket_count(db, emp.id)
    d["avg_resolution_hours"] = get_employee_avg_resolution(db, emp.id)
    return d

def add_history(db: Session, ticket_id: int, action: str, actor: str, details: str = None):
    h = TicketHistory(ticket_id=ticket_id, action=action, actor=actor, details=details)
    db.add(h)
    db.commit()

# ============ EMPLOYEE ROUTES ============

@app.get("/api/employees", response_model=List[EmployeeOut])
def list_employees(department: Optional[str] = None, db: Session = Depends(get_db)):
    q = db.query(Employee)
    if department:
        q = q.filter(Employee.department == department)
    employees = q.all()
    result = []
    for emp in employees:
        d = enrich_employee(emp, db)
        result.append(EmployeeOut(**d))
    return result

@app.post("/api/employees", response_model=EmployeeOut)
def create_employee(emp: EmployeeCreate, db: Session = Depends(get_db)):
    db_emp = Employee(**emp.dict())
    db.add(db_emp)
    db.commit()
    db.refresh(db_emp)
    d = enrich_employee(db_emp, db)
    return EmployeeOut(**d)

@app.get("/api/employees/{emp_id}", response_model=EmployeeOut)
def get_employee(emp_id: int, db: Session = Depends(get_db)):
    emp = db.query(Employee).filter(Employee.id == emp_id).first()
    if not emp:
        raise HTTPException(status_code=404, detail="Employee not found")
    d = enrich_employee(emp, db)
    return EmployeeOut(**d)

@app.put("/api/employees/{emp_id}", response_model=EmployeeOut)
def update_employee(emp_id: int, update: EmployeeUpdate, db: Session = Depends(get_db)):
    emp = db.query(Employee).filter(Employee.id == emp_id).first()
    if not emp:
        raise HTTPException(status_code=404, detail="Employee not found")
    for k, v in update.dict(exclude_none=True).items():
        setattr(emp, k, v)
    db.commit()
    db.refresh(emp)
    d = enrich_employee(emp, db)
    return EmployeeOut(**d)

@app.delete("/api/employees/{emp_id}")
def deactivate_employee(emp_id: int, db: Session = Depends(get_db)):
    emp = db.query(Employee).filter(Employee.id == emp_id).first()
    if not emp:
        raise HTTPException(status_code=404, detail="Employee not found")
    emp.is_active = False
    db.commit()
    return {"message": "Employee deactivated"}

# ============ TICKET ROUTES ============

@app.post("/api/tickets", response_model=TicketOut)
def create_ticket(ticket_data: TicketCreate, db: Session = Depends(get_db)):
    # Get all active employees for AI context
    employees = db.query(Employee).filter(Employee.is_active == True).all()
    emp_list = [enrich_employee(e, db) for e in employees]
    
    # AI Analysis
    try:
        analysis = analyze_ticket(
            title=ticket_data.title,
            description=ticket_data.description,
            submitter_name=ticket_data.submitter_name,
            submitter_email=ticket_data.submitter_email,
            employees=emp_list
        )
    except Exception as e:
        # Fallback if AI fails
        analysis = {
            "category": "Other",
            "ai_summary": f"Ticket submitted: {ticket_data.title}",
            "severity": "Medium",
            "sentiment": "Neutral",
            "resolution_path": "assign",
            "suggested_department": None,
            "suggested_employee_id": None,
            "suggested_employee_name": None,
            "confidence_score": 50.0,
            "estimated_resolution_hours": 4.0,
            "auto_response": None,
        }
    
    # Determine assignee
    assignee_id = None
    department = analysis.get("suggested_department")
    
    if analysis.get("resolution_path") == "assign":
        suggested_emp_id = analysis.get("suggested_employee_id")
        if suggested_emp_id:
            emp = db.query(Employee).filter(
                Employee.id == suggested_emp_id,
                Employee.is_active == True,
                Employee.availability_status != "On Leave"
            ).first()
            if emp:
                assignee_id = emp.id
    
    # Determine initial status
    if analysis.get("resolution_path") == "auto-resolve":
        status = "Resolved"
    elif assignee_id:
        status = "Assigned"
    else:
        status = "New"
    
    ticket = Ticket(
        title=ticket_data.title,
        description=ticket_data.description,
        submitter_name=ticket_data.submitter_name,
        submitter_email=ticket_data.submitter_email,
        category=analysis.get("category"),
        ai_summary=analysis.get("ai_summary"),
        severity=analysis.get("severity"),
        sentiment=analysis.get("sentiment"),
        resolution_path=analysis.get("resolution_path"),
        suggested_department=department,
        confidence_score=analysis.get("confidence_score"),
        estimated_resolution_hours=analysis.get("estimated_resolution_hours"),
        ai_response=analysis.get("auto_response"),
        status=status,
        department=department,
        assignee_id=assignee_id,
        resolved_at=datetime.utcnow() if status == "Resolved" else None,
    )
    db.add(ticket)
    db.commit()
    db.refresh(ticket)
    
    # Add history
    add_history(db, ticket.id, "Ticket Created", ticket_data.submitter_name,
                f"AI analyzed: {analysis.get('category')} | {analysis.get('severity')} | {analysis.get('resolution_path')}")
    if status == "Resolved":
        add_history(db, ticket.id, "Auto-Resolved", "AI System",
                    f"Confidence: {analysis.get('confidence_score')}%")
    elif assignee_id:
        emp = db.query(Employee).filter(Employee.id == assignee_id).first()
        add_history(db, ticket.id, "Assigned", "AI System",
                    f"Assigned to {emp.name} ({emp.department})")
    
    db.refresh(ticket)
    return ticket

@app.get("/api/tickets", response_model=List[TicketOut])
def list_tickets(
    status: Optional[str] = None,
    department: Optional[str] = None,
    severity: Optional[str] = None,
    category: Optional[str] = None,
    search: Optional[str] = None,
    db: Session = Depends(get_db)
):
    q = db.query(Ticket)
    if status:
        q = q.filter(Ticket.status == status)
    if department:
        q = q.filter(Ticket.department == department)
    if severity:
        q = q.filter(Ticket.severity == severity)
    if category:
        q = q.filter(Ticket.category == category)
    if search:
        q = q.filter(
            Ticket.title.contains(search) | Ticket.description.contains(search)
        )
    return q.order_by(Ticket.created_at.desc()).all()

@app.get("/api/tickets/{ticket_id}", response_model=TicketOut)
def get_ticket(ticket_id: int, db: Session = Depends(get_db)):
    ticket = db.query(Ticket).filter(Ticket.id == ticket_id).first()
    if not ticket:
        raise HTTPException(status_code=404, detail="Ticket not found")
    return ticket

@app.put("/api/tickets/{ticket_id}/status")
def update_ticket_status(ticket_id: int, update: TicketStatusUpdate, db: Session = Depends(get_db)):
    ticket = db.query(Ticket).filter(Ticket.id == ticket_id).first()
    if not ticket:
        raise HTTPException(status_code=404, detail="Ticket not found")
    
    old_status = ticket.status
    ticket.status = update.status
    ticket.updated_at = datetime.utcnow()
    
    if update.status == "Resolved":
        ticket.resolved_at = datetime.utcnow()
    
    add_history(db, ticket_id, "Status Updated", update.actor,
                f"{old_status} → {update.status}")
    db.commit()
    return {"message": "Status updated"}

@app.put("/api/tickets/{ticket_id}/assign")
def assign_ticket(ticket_id: int, update: TicketAssignUpdate, db: Session = Depends(get_db)):
    ticket = db.query(Ticket).filter(Ticket.id == ticket_id).first()
    if not ticket:
        raise HTTPException(status_code=404, detail="Ticket not found")
    
    old_assignee = ticket.assignee_id
    ticket.assignee_id = update.assignee_id
    if update.department:
        ticket.department = update.department
    ticket.status = "Assigned" if update.assignee_id else ticket.status
    ticket.updated_at = datetime.utcnow()
    
    emp_name = "Unassigned"
    if update.assignee_id:
        emp = db.query(Employee).filter(Employee.id == update.assignee_id).first()
        emp_name = emp.name if emp else "Unknown"
    
    add_history(db, ticket_id, "Reassigned", update.actor, f"Assigned to {emp_name}")
    db.commit()
    return {"message": "Ticket assigned"}

@app.post("/api/tickets/{ticket_id}/notes", response_model=TicketNoteOut)
def add_note(ticket_id: int, note: TicketNoteCreate, db: Session = Depends(get_db)):
    ticket = db.query(Ticket).filter(Ticket.id == ticket_id).first()
    if not ticket:
        raise HTTPException(status_code=404, detail="Ticket not found")
    
    db_note = TicketNote(ticket_id=ticket_id, **note.dict())
    db.add(db_note)
    
    if note.note_type == "info_request":
        ticket.status = "Pending Info"
        add_history(db, ticket_id, "Info Requested", note.author, note.content[:100])
    else:
        add_history(db, ticket_id, "Note Added", note.author, f"Internal note: {note.content[:100]}")
    
    ticket.updated_at = datetime.utcnow()
    db.commit()
    db.refresh(db_note)
    return db_note

@app.post("/api/tickets/{ticket_id}/feedback")
def submit_feedback(ticket_id: int, feedback: TicketFeedback, db: Session = Depends(get_db)):
    ticket = db.query(Ticket).filter(Ticket.id == ticket_id).first()
    if not ticket:
        raise HTTPException(status_code=404, detail="Ticket not found")
    ticket.auto_resolve_helpful = feedback.helpful
    add_history(db, ticket_id, "Feedback Received", ticket.submitter_name,
                "Marked as Helpful" if feedback.helpful else "Marked as Not Helpful")
    db.commit()
    return {"message": "Feedback recorded"}

@app.post("/api/tickets/escalate-check")
def check_escalations(db: Session = Depends(get_db)):
    """Check for high/critical tickets not picked up within 2 hours."""
    two_hours_ago = datetime.utcnow() - timedelta(hours=2)
    tickets = db.query(Ticket).filter(
        Ticket.severity.in_(["Critical", "High"]),
        Ticket.status.in_(["New", "Assigned"]),
        Ticket.created_at <= two_hours_ago,
        Ticket.escalated == False
    ).all()
    
    escalated_count = 0
    for ticket in tickets:
        # Find best available employee in same department
        if ticket.department:
            best_emp = db.query(Employee).filter(
                Employee.department == ticket.department,
                Employee.is_active == True,
                Employee.availability_status == "Available"
            ).first()
            
            if best_emp and best_emp.id != ticket.assignee_id:
                ticket.assignee_id = best_emp.id
                ticket.escalated = True
                add_history(db, ticket.id, "Escalated", "System",
                            f"Auto-escalated to {best_emp.name} after 2h SLA breach")
                escalated_count += 1
        
        if not ticket.escalated:
            ticket.escalated = True
    
    db.commit()
    return {"escalated": escalated_count}

# ============ ANALYTICS ROUTES ============

@app.get("/api/analytics", response_model=AnalyticsOut)
def get_analytics(db: Session = Depends(get_db)):
    total = db.query(Ticket).count()
    open_t = db.query(Ticket).filter(Ticket.status.notin_(["Resolved", "Closed"])).count()
    resolved_t = db.query(Ticket).filter(Ticket.status.in_(["Resolved", "Closed"])).count()
    auto_resolved = db.query(Ticket).filter(Ticket.resolution_path == "auto-resolve").count()
    escalated = db.query(Ticket).filter(Ticket.escalated == True).count()
    
    # Auto-resolution success rate
    auto_with_feedback = db.query(Ticket).filter(
        Ticket.resolution_path == "auto-resolve",
        Ticket.auto_resolve_helpful.isnot(None)
    ).all()
    
    success_rate = None
    if auto_with_feedback:
        helpful = sum(1 for t in auto_with_feedback if t.auto_resolve_helpful)
        success_rate = round(helpful / len(auto_with_feedback) * 100, 1)
    
    # Department breakdown
    dept_breakdown = db.query(
        Ticket.department,
        func.count(Ticket.id).label("count")
    ).filter(Ticket.department.isnot(None)).group_by(Ticket.department).all()
    
    dept_breakdown_list = [
        {"department": r.department or "Unassigned", "count": r.count}
        for r in dept_breakdown
    ]
    
    # Avg resolution by department
    all_resolved = db.query(Ticket).filter(
        Ticket.resolved_at.isnot(None),
        Ticket.department.isnot(None)
    ).all()
    
    dept_res_times = {}
    for t in all_resolved:
        if t.department and t.resolved_at and t.created_at:
            hours = (t.resolved_at - t.created_at).total_seconds() / 3600
            dept_res_times.setdefault(t.department, []).append(hours)
    
    avg_res_list = [
        {"department": dept, "avg_hours": round(sum(times)/len(times), 2)}
        for dept, times in dept_res_times.items()
    ]
    
    # Top categories
    cat_breakdown = db.query(
        Ticket.category,
        func.count(Ticket.id).label("count")
    ).filter(Ticket.category.isnot(None)).group_by(Ticket.category).order_by(func.count(Ticket.id).desc()).limit(5).all()
    
    top_cats = [{"category": r.category, "count": r.count} for r in cat_breakdown]
    
    # Severity breakdown
    sev_breakdown = db.query(
        Ticket.severity,
        func.count(Ticket.id).label("count")
    ).filter(Ticket.severity.isnot(None)).group_by(Ticket.severity).all()
    
    sev_list = [{"severity": r.severity, "count": r.count} for r in sev_breakdown]
    
    return AnalyticsOut(
        total_tickets=total,
        open_tickets=open_t,
        resolved_tickets=resolved_t,
        auto_resolved_tickets=auto_resolved,
        escalated_tickets=escalated,
        auto_resolution_success_rate=success_rate,
        department_breakdown=dept_breakdown_list,
        avg_resolution_by_department=avg_res_list,
        top_categories=top_cats,
        severity_breakdown=sev_list,
    )

if __name__ == "__main__":
    import uvicorn
    uvicorn.run(app, host="0.0.0.0", port=8000)
