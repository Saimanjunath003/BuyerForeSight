from sqlalchemy import create_engine, Column, Integer, String, Float, DateTime, Text, Boolean, ForeignKey, JSON
from sqlalchemy.ext.declarative import declarative_base
from sqlalchemy.orm import sessionmaker, relationship
from datetime import datetime

SQLALCHEMY_DATABASE_URL = "sqlite:////tmp/ticketing.db"
engine = create_engine(SQLALCHEMY_DATABASE_URL, connect_args={"check_same_thread": False})
SessionLocal = sessionmaker(autocommit=False, autoflush=False, bind=engine)
Base = declarative_base()

def get_db():
    db = SessionLocal()
    try:
        yield db
    finally:
        db.close()

class Employee(Base):
    __tablename__ = "employees"
    id = Column(Integer, primary_key=True, index=True)
    name = Column(String, nullable=False)
    email = Column(String, unique=True, nullable=False)
    department = Column(String, nullable=False)
    role = Column(String, nullable=False)
    skill_tags = Column(JSON, default=[])
    availability_status = Column(String, default="Available")  # Available, Busy, On Leave
    is_active = Column(Boolean, default=True)
    created_at = Column(DateTime, default=datetime.utcnow)
    tickets = relationship("Ticket", back_populates="assignee")

class Ticket(Base):
    __tablename__ = "tickets"
    id = Column(Integer, primary_key=True, index=True)
    title = Column(String, nullable=False)
    description = Column(Text, nullable=False)
    submitter_name = Column(String, nullable=False)
    submitter_email = Column(String, nullable=False)
    
    # AI Analysis fields
    category = Column(String)
    ai_summary = Column(Text)
    severity = Column(String)
    sentiment = Column(String)
    resolution_path = Column(String)  # auto-resolve or assign
    suggested_department = Column(String)
    confidence_score = Column(Float)
    estimated_resolution_hours = Column(Float)
    ai_response = Column(Text)  # auto-resolve response
    
    # Lifecycle
    status = Column(String, default="New")  # New, Assigned, In Progress, Pending Info, Resolved, Closed
    department = Column(String)
    assignee_id = Column(Integer, ForeignKey("employees.id"), nullable=True)
    assignee = relationship("Employee", back_populates="tickets")
    
    # Feedback
    auto_resolve_helpful = Column(Boolean, nullable=True)
    
    # Escalation
    escalated = Column(Boolean, default=False)
    
    created_at = Column(DateTime, default=datetime.utcnow)
    updated_at = Column(DateTime, default=datetime.utcnow, onupdate=datetime.utcnow)
    resolved_at = Column(DateTime, nullable=True)
    
    notes = relationship("TicketNote", back_populates="ticket")
    history = relationship("TicketHistory", back_populates="ticket")

class TicketNote(Base):
    __tablename__ = "ticket_notes"
    id = Column(Integer, primary_key=True, index=True)
    ticket_id = Column(Integer, ForeignKey("tickets.id"))
    author = Column(String, nullable=False)
    content = Column(Text, nullable=False)
    note_type = Column(String, default="internal")  # internal, info_request
    created_at = Column(DateTime, default=datetime.utcnow)
    ticket = relationship("Ticket", back_populates="notes")

class TicketHistory(Base):
    __tablename__ = "ticket_history"
    id = Column(Integer, primary_key=True, index=True)
    ticket_id = Column(Integer, ForeignKey("tickets.id"))
    action = Column(String, nullable=False)
    actor = Column(String, nullable=False)
    details = Column(Text)
    created_at = Column(DateTime, default=datetime.utcnow)
    ticket = relationship("Ticket", back_populates="history")

def create_tables():
    Base.metadata.create_all(bind=engine)
