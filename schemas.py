from pydantic import BaseModel, EmailStr
from typing import Optional, List, Any
from datetime import datetime

class EmployeeCreate(BaseModel):
    name: str
    email: str
    department: str
    role: str
    skill_tags: List[str] = []
    availability_status: str = "Available"

class EmployeeUpdate(BaseModel):
    name: Optional[str] = None
    email: Optional[str] = None
    department: Optional[str] = None
    role: Optional[str] = None
    skill_tags: Optional[List[str]] = None
    availability_status: Optional[str] = None
    is_active: Optional[bool] = None

class EmployeeOut(BaseModel):
    id: int
    name: str
    email: str
    department: str
    role: str
    skill_tags: List[str]
    availability_status: str
    is_active: bool
    open_ticket_count: int = 0
    avg_resolution_hours: Optional[float] = None
    created_at: datetime

    class Config:
        from_attributes = True

class TicketCreate(BaseModel):
    title: str
    description: str
    submitter_name: str
    submitter_email: str

class TicketNoteCreate(BaseModel):
    author: str
    content: str
    note_type: str = "internal"

class TicketStatusUpdate(BaseModel):
    status: str
    actor: str = "System"

class TicketAssignUpdate(BaseModel):
    assignee_id: Optional[int] = None
    department: Optional[str] = None
    actor: str = "Admin"

class TicketFeedback(BaseModel):
    helpful: bool

class TicketNoteOut(BaseModel):
    id: int
    ticket_id: int
    author: str
    content: str
    note_type: str
    created_at: datetime

    class Config:
        from_attributes = True

class TicketHistoryOut(BaseModel):
    id: int
    ticket_id: int
    action: str
    actor: str
    details: Optional[str]
    created_at: datetime

    class Config:
        from_attributes = True

class TicketOut(BaseModel):
    id: int
    title: str
    description: str
    submitter_name: str
    submitter_email: str
    category: Optional[str]
    ai_summary: Optional[str]
    severity: Optional[str]
    sentiment: Optional[str]
    resolution_path: Optional[str]
    suggested_department: Optional[str]
    confidence_score: Optional[float]
    estimated_resolution_hours: Optional[float]
    ai_response: Optional[str]
    status: str
    department: Optional[str]
    assignee_id: Optional[int]
    assignee: Optional[EmployeeOut]
    auto_resolve_helpful: Optional[bool]
    escalated: bool
    created_at: datetime
    updated_at: datetime
    resolved_at: Optional[datetime]
    notes: List[TicketNoteOut] = []
    history: List[TicketHistoryOut] = []

    class Config:
        from_attributes = True

class AnalyticsOut(BaseModel):
    total_tickets: int
    open_tickets: int
    resolved_tickets: int
    auto_resolved_tickets: int
    escalated_tickets: int
    auto_resolution_success_rate: Optional[float]
    department_breakdown: List[dict]
    avg_resolution_by_department: List[dict]
    top_categories: List[dict]
    severity_breakdown: List[dict]
