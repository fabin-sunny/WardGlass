from datetime import datetime
from typing import Optional, List
from sqlalchemy import String, Boolean, DateTime, Integer, Float, ForeignKey, JSON
from sqlalchemy.orm import DeclarativeBase, Mapped, mapped_column
from sqlalchemy.sql import func

class Base(DeclarativeBase):
    pass

class User(Base):
    __tablename__ = "users"

    id: Mapped[int] = mapped_column(primary_key=True)
    github_id: Mapped[str] = mapped_column(String, unique=True, index=True)
    username: Mapped[str] = mapped_column(String)
    avatar_url: Mapped[Optional[str]] = mapped_column(String, nullable=True)
    encrypted_grok_key: Mapped[Optional[str]] = mapped_column(String, nullable=True)
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), server_default=func.now())

class Repo(Base):
    __tablename__ = "repos"

    id: Mapped[int] = mapped_column(primary_key=True)
    github_repo_id: Mapped[Optional[str]] = mapped_column(String, nullable=True, index=True)
    full_name: Mapped[str] = mapped_column(String)
    is_private: Mapped[bool] = mapped_column(Boolean, default=False)
    owner_user_id: Mapped[Optional[int]] = mapped_column(ForeignKey("users.id"), nullable=True)
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), server_default=func.now())

class Scan(Base):
    __tablename__ = "scans"

    id: Mapped[str] = mapped_column(String, primary_key=True)
    repo_id: Mapped[int] = mapped_column(ForeignKey("repos.id"))
    triggered_by_user_id: Mapped[Optional[int]] = mapped_column(ForeignKey("users.id"), nullable=True)
    status: Mapped[str] = mapped_column(String, default="queued") # queued, running, completed, failed
    scan_type: Mapped[str] = mapped_column(String, default="quick") # quick, deep
    include_dependency_scan: Mapped[bool] = mapped_column(Boolean, default=False)
    detected_stack: Mapped[Optional[list]] = mapped_column(JSON, nullable=True)
    commit_sha: Mapped[Optional[str]] = mapped_column(String, nullable=True)
    pr_number: Mapped[Optional[int]] = mapped_column(Integer, nullable=True)
    overall_score: Mapped[Optional[float]] = mapped_column(Float, nullable=True)
    started_at: Mapped[Optional[datetime]] = mapped_column(DateTime(timezone=True), nullable=True)
    completed_at: Mapped[Optional[datetime]] = mapped_column(DateTime(timezone=True), nullable=True)

class Finding(Base):
    __tablename__ = "findings"

    id: Mapped[int] = mapped_column(primary_key=True)
    scan_id: Mapped[str] = mapped_column(ForeignKey("scans.id"))
    file_path: Mapped[str] = mapped_column(String)
    line_start: Mapped[int] = mapped_column(Integer)
    line_end: Mapped[int] = mapped_column(Integer)
    owasp_category: Mapped[str] = mapped_column(String)
    rule_id: Mapped[str] = mapped_column(String)
    tool_source: Mapped[str] = mapped_column(String) # semgrep, gitleaks, trivy
    tool_severity: Mapped[str] = mapped_column(String)
    fingerprint: Mapped[str] = mapped_column(String, index=True)
    explanation_technical: Mapped[Optional[str]] = mapped_column(String, nullable=True)
    explanation_beginner: Mapped[Optional[str]] = mapped_column(String, nullable=True)
    suggested_fix_diff: Mapped[Optional[str]] = mapped_column(String, nullable=True)
    context: Mapped[Optional[str]] = mapped_column(String, nullable=True)
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), server_default=func.now())

class Report(Base):
    __tablename__ = "reports"

    id: Mapped[int] = mapped_column(primary_key=True)
    scan_id: Mapped[str] = mapped_column(ForeignKey("scans.id"), unique=True)
    is_public: Mapped[bool] = mapped_column(Boolean, default=False)
    share_token: Mapped[Optional[str]] = mapped_column(String, unique=True, nullable=True)
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), server_default=func.now())

class ScanHistorySummary(Base):
    __tablename__ = "scan_history_summary"

    id: Mapped[int] = mapped_column(primary_key=True)
    repo_id: Mapped[int] = mapped_column(ForeignKey("repos.id"))
    scan_id: Mapped[str] = mapped_column(ForeignKey("scans.id"))
    scan_date: Mapped[datetime] = mapped_column(DateTime(timezone=True))
    overall_score: Mapped[float] = mapped_column(Float)
    findings_by_category: Mapped[dict] = mapped_column(JSON)
