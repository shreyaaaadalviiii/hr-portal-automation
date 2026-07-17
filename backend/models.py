from datetime import datetime
from sqlalchemy import (
    Column,
    Integer,
    String,
    Boolean,
    DateTime,
    Date,
    ForeignKey,
    Table,
)
from sqlalchemy.orm import relationship
from database import Base

# Many-to-Many association table for Questions and Tags
question_tags = Table(
    "question_tags",
    Base.metadata,
    Column("question_id", Integer, ForeignKey("questions.id", ondelete="CASCADE"), primary_key=True),
    Column("tag_id", Integer, ForeignKey("tags.id", ondelete="CASCADE"), primary_key=True)
)

# Many-to-Many association table for Surveys and Questions
survey_questions = Table(
    "survey_questions",
    Base.metadata,
    Column("survey_id", Integer, ForeignKey("surveys.id", ondelete="CASCADE"), primary_key=True),
    Column("question_id", Integer, ForeignKey("questions.id", ondelete="CASCADE"), primary_key=True)
)


class Department(Base):
    __tablename__ = "departments"

    id = Column(Integer, primary_key=True, index=True)
    name = Column(String, unique=True, index=True, nullable=False)
    description = Column(String, nullable=True)

    # Relationships
    users = relationship("User", back_populates="department")


class Role(Base):
    __tablename__ = "roles"

    id = Column(Integer, primary_key=True, index=True)
    name = Column(String, unique=True, index=True, nullable=False)
    description = Column(String, nullable=True)

    # Relationships
    users = relationship("User", back_populates="role")


class User(Base):
    __tablename__ = "users"

    id = Column(Integer, primary_key=True, index=True)
    name = Column(String, nullable=False)
    email = Column(String, unique=True, index=True, nullable=False)
    department_id = Column(Integer, ForeignKey("departments.id"), nullable=False)
    role_id = Column(Integer, ForeignKey("roles.id"), nullable=False)
    is_active = Column(Boolean, default=True)

    # Relationships
    department = relationship("Department", back_populates="users")
    role = relationship("Role", back_populates="users")
    tokens = relationship("SurveyToken", back_populates="user", cascade="all, delete-orphan")
    email_logs = relationship("EmailLog", back_populates="user", cascade="all, delete-orphan")


class Question(Base):
    __tablename__ = "questions"

    id = Column(Integer, primary_key=True, index=True)
    question_text = Column(String, nullable=False)
    question_type = Column(String, default="rating")  # "rating" (1-5 scale) or "text" (open comment)
    is_active = Column(Boolean, default=True)
    is_custom = Column(Boolean, default=False, nullable=True)
    survey_id = Column(Integer, ForeignKey("surveys.id", ondelete="CASCADE"), nullable=True)
    category = Column(String, nullable=True)

    # Relationships
    tags = relationship("Tag", secondary=question_tags, back_populates="questions")
    survey_questions = relationship("Survey", secondary=survey_questions, back_populates="questions")
    answers = relationship("ResponseAnswer", back_populates="question")


class Tag(Base):
    __tablename__ = "tags"

    id = Column(Integer, primary_key=True, index=True)
    tag_name = Column(String, unique=True, index=True, nullable=False)
    tag_type = Column(String, default="department")  # "core", "department", "designation", etc.

    # Relationships
    questions = relationship("Question", secondary=question_tags, back_populates="tags")


class Survey(Base):
    __tablename__ = "surveys"

    id = Column(Integer, primary_key=True, index=True)
    name = Column(String, nullable=False)
    start_date = Column(Date, nullable=False)
    end_date = Column(Date, nullable=False)
    is_anonymous = Column(Boolean, default=True)
    target_departments = Column(String, nullable=True)  # Comma-separated department IDs
    status = Column(String, default="draft")  # "draft", "published", "closed"
    created_at = Column(DateTime, default=datetime.utcnow)

    # Relationships
    questions = relationship("Question", secondary=survey_questions, back_populates="survey_questions")
    tokens = relationship("SurveyToken", back_populates="survey", cascade="all, delete-orphan")
    responses = relationship("Response", back_populates="survey", cascade="all, delete-orphan")
    email_logs = relationship("EmailLog", back_populates="survey", cascade="all, delete-orphan")


class SurveyToken(Base):
    __tablename__ = "survey_tokens"

    token = Column(String, primary_key=True, unique=True, index=True)
    survey_id = Column(Integer, ForeignKey("surveys.id", ondelete="CASCADE"), nullable=False)
    user_id = Column(Integer, ForeignKey("users.id", ondelete="CASCADE"), nullable=False)
    is_used = Column(Boolean, default=False)
    sent_at = Column(DateTime, default=datetime.utcnow)

    # Relationships
    survey = relationship("Survey", back_populates="tokens")
    user = relationship("User", back_populates="tokens")


class Response(Base):
    __tablename__ = "responses"

    id = Column(Integer, primary_key=True, index=True)
    survey_id = Column(Integer, ForeignKey("surveys.id", ondelete="CASCADE"), nullable=False)
    department_name = Column(String, nullable=False)  # Kept as string to preserve anonymity
    role_name = Column(String, nullable=True)          # Kept as string to preserve anonymity
    submitted_at = Column(DateTime, default=datetime.utcnow)

    # Relationships
    survey = relationship("Survey", back_populates="responses")
    answers = relationship("ResponseAnswer", back_populates="response", cascade="all, delete-orphan")


class ResponseAnswer(Base):
    __tablename__ = "response_answers"

    id = Column(Integer, primary_key=True, index=True)
    response_id = Column(Integer, ForeignKey("responses.id", ondelete="CASCADE"), nullable=False)
    question_id = Column(Integer, ForeignKey("questions.id"), nullable=False)
    answer_text = Column(String, nullable=True)        # For comment/text questions
    answer_rating = Column(Integer, nullable=True)     # For rating scale questions (1-5)

    # Relationships
    response = relationship("Response", back_populates="answers")
    question = relationship("Question", back_populates="answers")


class EmailLog(Base):
    __tablename__ = "email_logs"

    id = Column(Integer, primary_key=True, index=True)
    survey_id = Column(Integer, ForeignKey("surveys.id", ondelete="CASCADE"), nullable=False)
    user_id = Column(Integer, ForeignKey("users.id", ondelete="CASCADE"), nullable=False)
    recipient_email = Column(String, nullable=False)
    status = Column(String, nullable=False)            # "sent" or "failed"
    sent_at = Column(DateTime, default=datetime.utcnow)

    # Relationships
    survey = relationship("Survey", back_populates="email_logs")
    user = relationship("User", back_populates="email_logs")
