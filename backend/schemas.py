from datetime import date, datetime
from typing import List, Optional, Dict, Any
from pydantic import BaseModel, EmailStr


class DepartmentResponse(BaseModel):
    id: int
    name: str
    description: Optional[str] = None

    class Config:
        orm_mode = True
        from_attributes = True


class RoleResponse(BaseModel):
    id: int
    name: str
    description: Optional[str] = None

    class Config:
        orm_mode = True
        from_attributes = True


class UserResponse(BaseModel):
    id: int
    name: str
    email: str
    department_id: int
    role_id: int
    is_active: bool
    department: Optional[DepartmentResponse] = None
    role: Optional[RoleResponse] = None

    class Config:
        orm_mode = True
        from_attributes = True


class TagResponse(BaseModel):
    id: int
    tag_name: str
    tag_type: str

    class Config:
        orm_mode = True
        from_attributes = True


class QuestionResponse(BaseModel):
    id: int
    question_text: str
    question_type: str
    tags: List[TagResponse] = []

    class Config:
        orm_mode = True
        from_attributes = True


class CustomQuestionCreate(BaseModel):
    question_text: str
    question_type: str
    category: Optional[str] = "Other"


class SurveyCreate(BaseModel):
    name: str
    target_departments: List[int]  # List of department IDs
    start_date: date
    end_date: date
    is_anonymous: Optional[bool] = True
    custom_questions: Optional[List[CustomQuestionCreate]] = []


class SurveyQuestionResponse(BaseModel):
    id: int
    question_text: str
    question_type: str
    is_custom: Optional[bool] = False
    category: Optional[str] = None

    class Config:
        orm_mode = True
        from_attributes = True


class SurveyResponse(BaseModel):
    id: int
    name: str
    start_date: date
    end_date: date
    is_anonymous: bool
    target_departments: Optional[str] = None
    status: str
    created_at: datetime
    questions: List[SurveyQuestionResponse] = []
    response_count: int = 0
    total_sent: int = 0

    class Config:
        orm_mode = True
        from_attributes = True


class ResponseAnswerSubmit(BaseModel):
    question_id: int
    answer_rating: Optional[int] = None  # Scale of 1-5
    answer_text: Optional[str] = None    # Open text feedback


class ResponseSubmit(BaseModel):
    token: str
    answers: List[ResponseAnswerSubmit]


class ResponseAnswerDetail(BaseModel):
    question_id: int
    question_text: str
    question_type: str
    answer_rating: Optional[int] = None
    answer_text: Optional[str] = None

    class Config:
        orm_mode = True
        from_attributes = True


class ResponseDetail(BaseModel):
    id: int
    department_name: str
    role_name: Optional[str] = None
    submitted_at: datetime
    answers: List[ResponseAnswerDetail] = []

    class Config:
        orm_mode = True
        from_attributes = True


class EmailLogResponse(BaseModel):
    id: int
    recipient_email: str
    status: str
    sent_at: datetime

    class Config:
        orm_mode = True
        from_attributes = True


class SurveyTokenDetails(BaseModel):
    token: str
    employee_name: str
    employee_email: str
    is_used: bool
    sent_at: datetime

    class Config:
        orm_mode = True
        from_attributes = True


class QuestionStats(BaseModel):
    question_id: int
    question_text: str
    question_type: str
    is_custom: Optional[bool] = False
    category: Optional[str] = None
    average_rating: Optional[float] = None
    total_responses: int
    rating_distribution: Dict[int, int]  # maps rating (1..5) to count
    text_responses: List[str] = []       # list of comments if text type or attached comments


class SurveyDashboardDetails(BaseModel):
    survey: SurveyResponse
    stats: Dict[str, Any] = {}  # general stats like average overall score, department counts
    question_stats: List[QuestionStats] = []
    responses: List[ResponseDetail] = []
    tokens: List[SurveyTokenDetails] = []
    email_logs: List[EmailLogResponse] = []

    class Config:
        orm_mode = True
        from_attributes = True


class UserCreateInput(BaseModel):
    name: str
    email: EmailStr
    department_id: int
    role_id: int


class UserUpdateInput(BaseModel):
    name: str
    email: EmailStr
    department_id: int
    role_id: int
    is_active: bool


class UserDetail(BaseModel):
    id: int
    name: str
    email: str
    department_id: int
    department: str
    role_id: int
    role: str
    is_active: bool

    class Config:
        orm_mode = True
        from_attributes = True
