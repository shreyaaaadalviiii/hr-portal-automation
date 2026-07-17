import csv
import io
import secrets
from datetime import date, datetime
from typing import List, Optional
import pandas as pd

from fastapi import APIRouter, Depends, HTTPException, status
from fastapi.responses import StreamingResponse
from sqlalchemy.orm import Session

from database import get_db
import models
import schemas
from routes.send_email import send_single_email

router = APIRouter(prefix="/surveys", tags=["surveys"])


@router.get("/departments", response_model=List[schemas.DepartmentResponse])
def get_departments(db: Session = Depends(get_db)):
    return db.query(models.Department).all()


@router.get("/roles", response_model=List[schemas.RoleResponse])
def get_roles(db: Session = Depends(get_db)):
    return db.query(models.Role).all()


@router.get("/employees", response_model=List[schemas.UserResponse])
def get_employees(db: Session = Depends(get_db)):
    return db.query(models.User).filter(models.User.is_active == True).all()


@router.post("/create", response_model=schemas.SurveyResponse)
def create_survey(data: schemas.SurveyCreate, db: Session = Depends(get_db)):
    # 1. Fetch targeted departments
    departments = (
        db.query(models.Department)
        .filter(models.Department.id.in_(data.target_departments))
        .all()
    )
    if not departments:
        raise HTTPException(
            status_code=400, detail="At least one valid target department must be selected"
        )

    # 2. Collect tags matching core and selected departments
    tag_names = ["core"]
    for dept in departments:
        tag_names.append(dept.name.lower())

    # Fetch these tags from database
    tags = db.query(models.Tag).filter(models.Tag.tag_name.in_(tag_names)).all()
    tag_ids = [t.id for t in tags]

    # 3. Query questions that have these tags
    # We select questions associated with the selected tag IDs
    matching_questions = (
        db.query(models.Question)
        .join(models.Question.tags)
        .filter(models.Tag.id.in_(tag_ids))
        .filter(models.Question.is_active == True)
        .filter(models.Question.is_custom == False)
        .distinct()
        .all()
    )

    # Validate custom questions
    custom_texts = set()
    allowed_categories = {"General", "Culture", "Leadership", "Communication", "Growth", "Recognition", "Wellbeing", "Other"}
    if data.custom_questions:
        for cq in data.custom_questions:
            text = cq.question_text.strip()
            if not text:
                raise HTTPException(status_code=400, detail="Custom question text cannot be empty")
            if len(text) < 10 or len(text) > 300:
                raise HTTPException(
                    status_code=400,
                    detail="Custom question text must be between 10 and 300 characters"
                )
            if text.lower() in custom_texts:
                raise HTTPException(status_code=400, detail="Duplicate custom question text in the same survey")
            custom_texts.add(text.lower())
            
            if cq.category and cq.category not in allowed_categories:
                raise HTTPException(status_code=400, detail=f"Invalid category: '{cq.category}'")

    # Convert target_departments list of IDs to comma-separated string
    target_departments_str = ",".join(map(str, data.target_departments))

    # 4. Create Survey
    new_survey = models.Survey(
        name=data.name,
        start_date=data.start_date,
        end_date=data.end_date,
        is_anonymous=data.is_anonymous,
        target_departments=target_departments_str,
        status="draft",
    )

    # Link matched questions
    new_survey.questions.extend(matching_questions)

    # Save survey first to get survey ID
    db.add(new_survey)
    db.flush()

    # Link and save custom questions
    if data.custom_questions:
        for cq in data.custom_questions:
            custom_q = models.Question(
                question_text=cq.question_text.strip(),
                question_type=cq.question_type,
                is_custom=True,
                survey_id=new_survey.id,
                category=cq.category or "Other",
                is_active=True
            )
            db.add(custom_q)
            db.flush()
            new_survey.questions.append(custom_q)

    db.commit()
    db.refresh(new_survey)

    return new_survey


@router.get("", response_model=List[schemas.SurveyResponse])
def get_surveys(db: Session = Depends(get_db)):
    surveys = db.query(models.Survey).order_by(models.Survey.created_at.desc()).all()

    # Populate response_count and total_sent dynamically
    for s in surveys:
        s.response_count = (
            db.query(models.Response).filter(models.Response.survey_id == s.id).count()
        )
        s.total_sent = (
            db.query(models.SurveyToken).filter(models.SurveyToken.survey_id == s.id).count()
        )

    return surveys


@router.post("/{survey_id}/publish")
def publish_survey(survey_id: int, db: Session = Depends(get_db)):
    survey = db.query(models.Survey).filter(models.Survey.id == survey_id).first()
    if not survey:
        raise HTTPException(status_code=404, detail="Survey not found")

    if survey.status == "published":
        raise HTTPException(status_code=400, detail="Survey is already published")

    if not survey.target_departments:
        raise HTTPException(
            status_code=400, detail="Survey target departments are invalid or empty"
        )

    # Parse targeted departments
    dept_ids = [int(x) for x in survey.target_departments.split(",") if x]

    # Fetch users in targeted departments
    target_users = (
        db.query(models.User)
        .filter(models.User.department_id.in_(dept_ids))
        .filter(models.User.is_active == True)
        .all()
    )

    if not target_users:
        # No users to survey, but we still update status to published
        survey.status = "published"
        db.commit()
        return {
            "message": "Survey published, but no active employees found in the target departments",
            "success_count": 0,
            "failed_count": 0,
        }

    success_count = 0
    failed_count = 0

    for user in target_users:
        # Generate secure random token
        token_str = secrets.token_hex(16)

        # Save token
        survey_token = models.SurveyToken(
            token=token_str,
            survey_id=survey.id,
            user_id=user.id,
            is_used=False,
            sent_at=datetime.utcnow(),
        )
        db.add(survey_token)

        # Build email content
        subject = f"Survey Invitation: {survey.name}"
        body = (
            f"Hello {user.name},\n\n"
            f"We value your feedback.\n\n"
            f"Please take 5 minutes to complete the Employee Engagement Survey: {survey.name}.\n\n"
            f"Your responses are anonymous.\n\n"
            f"Start Survey: http://localhost:5173/?token={token_str}\n\n"
            f"Thank you."
        )

        try:
            # Send email via Gmail API integration
            send_single_email(to_email=user.email, subject=subject, content=body)

            # Log email as sent
            email_log = models.EmailLog(
                survey_id=survey.id,
                user_id=user.id,
                recipient_email=user.email,
                status="sent",
                sent_at=datetime.utcnow(),
            )
            db.add(email_log)
            success_count += 1

        except Exception as e:
            print(f"Failed to send email to {user.email}: {str(e)}")
            # Log email as failed in the DB, but continue the loop so other employees receive surveys
            email_log = models.EmailLog(
                survey_id=survey.id,
                user_id=user.id,
                recipient_email=user.email,
                status="failed",
                sent_at=datetime.utcnow(),
            )
            db.add(email_log)
            failed_count += 1

    survey.status = "published"
    db.commit()

    return {
        "message": f"Survey published successfully. Attempted dispatches: {len(target_users)}.",
        "success_count": success_count,
        "failed_count": failed_count,
    }


@router.get("/token/{token}", response_model=schemas.SurveyQuestionResponse)
def get_survey_question_by_token(token: str, db: Session = Depends(get_db)):
    # public path for rendering survey form
    survey_token = (
        db.query(models.SurveyToken).filter(models.SurveyToken.token == token).first()
    )
    if not survey_token:
        raise HTTPException(status_code=400, detail="Invalid or expired survey token")

    if survey_token.is_used:
        raise HTTPException(status_code=400, detail="This survey token has already been used")

    survey = (
        db.query(models.Survey)
        .filter(models.Survey.id == survey_token.survey_id)
        .first()
    )
    if not survey:
        raise HTTPException(status_code=404, detail="Survey not found")

    # Check date boundaries
    today = date.today()
    if today < survey.start_date:
        raise HTTPException(status_code=400, detail="This survey has not started yet")
    if today > survey.end_date:
        raise HTTPException(status_code=400, detail="This survey has expired and is now closed")

    if survey.status != "published":
        raise HTTPException(status_code=400, detail="This survey is not currently open")

    # Return questions list along with survey name and id
    # Since schemas.SurveyQuestionResponse doesn't match Survey structure exactly, we build response
    return {
        "id": survey.id,
        "question_text": survey.name,  # reusing question_text for survey name
        "question_type": "anonymous" if survey.is_anonymous else "identified",
    }


# Helper schema override since get_survey_questions needs custom details
@router.get("/token/{token}/details")
def get_survey_details(token: str, db: Session = Depends(get_db)):
    survey_token = (
        db.query(models.SurveyToken).filter(models.SurveyToken.token == token).first()
    )
    if not survey_token:
        raise HTTPException(status_code=400, detail="Invalid survey token")

    if survey_token.is_used:
        raise HTTPException(status_code=400, detail="This survey token has already been used")

    survey = (
        db.query(models.Survey)
        .filter(models.Survey.id == survey_token.survey_id)
        .first()
    )
    if not survey:
        raise HTTPException(status_code=404, detail="Survey not found")

    today = date.today()
    if today < survey.start_date or today > survey.end_date:
        raise HTTPException(status_code=400, detail="Survey window is closed")

    if survey.status != "published":
        raise HTTPException(status_code=400, detail="Survey is not active")

    # Fetch questions
    questions = survey.questions

    return {
        "survey_id": survey.id,
        "survey_name": survey.name,
        "is_anonymous": survey.is_anonymous,
        "questions": [
            {
                "id": q.id,
                "question_text": q.question_text,
                "question_type": q.question_type,
            }
            for q in questions
        ],
    }


@router.post("/responses")
def submit_response(data: schemas.ResponseSubmit, db: Session = Depends(get_db)):
    survey_token = (
        db.query(models.SurveyToken).filter(models.SurveyToken.token == data.token).first()
    )
    if not survey_token:
        raise HTTPException(status_code=400, detail="Invalid token")

    if survey_token.is_used:
        raise HTTPException(status_code=400, detail="Token already used")

    survey = (
        db.query(models.Survey)
        .filter(models.Survey.id == survey_token.survey_id)
        .first()
    )
    if not survey:
        raise HTTPException(status_code=404, detail="Survey not found")

    # Fetch user's department and role at response submission time
    user = db.query(models.User).filter(models.User.id == survey_token.user_id).first()
    if not user:
        raise HTTPException(status_code=400, detail="Associated employee record not found")

    # Create response
    new_response = models.Response(
        survey_id=survey.id,
        department_name=user.department.name,
        role_name=user.role.name if user.role else None,
        submitted_at=datetime.utcnow(),
    )
    db.add(new_response)
    db.flush()  # gets new_response.id

    # Create answers
    for ans in data.answers:
        # Check that this question is in the survey
        is_valid_question = any(q.id == ans.question_id for q in survey.questions)
        if not is_valid_question:
            continue

        response_answer = models.ResponseAnswer(
            response_id=new_response.id,
            question_id=ans.question_id,
            answer_rating=ans.answer_rating,
            answer_text=ans.answer_text,
        )
        db.add(response_answer)

    # Mark token as used
    survey_token.is_used = True
    db.commit()

    return {"message": "Survey response submitted successfully"}


@router.get("/{survey_id}/details", response_model=schemas.SurveyDashboardDetails)
def get_survey_dashboard_details(survey_id: int, db: Session = Depends(get_db)):
    survey = db.query(models.Survey).filter(models.Survey.id == survey_id).first()
    if not survey:
        raise HTTPException(status_code=404, detail="Survey not found")

    survey_resp = schemas.SurveyResponse.from_orm(survey)
    survey_resp.response_count = (
        db.query(models.Response).filter(models.Response.survey_id == survey.id).count()
    )
    survey_resp.total_sent = (
        db.query(models.SurveyToken).filter(models.SurveyToken.survey_id == survey.id).count()
    )

    # Fetch all responses
    responses = (
        db.query(models.Response)
        .filter(models.Response.survey_id == survey_id)
        .order_by(models.Response.submitted_at.desc())
        .all()
    )

    responses_list = []
    for resp in responses:
        ans_list = []
        for ans in resp.answers:
            ans_list.append(
                schemas.ResponseAnswerDetail(
                    question_id=ans.question_id,
                    question_text=ans.question_text if hasattr(ans, "question_text") else (ans.question.question_text if ans.question else "Unknown Question"),
                    question_type=ans.question.question_type if ans.question else "rating",
                    answer_rating=ans.answer_rating,
                    answer_text=ans.answer_text,
                )
            )

        responses_list.append(
            schemas.ResponseDetail(
                id=resp.id,
                department_name=resp.department_name,
                role_name=resp.role_name,
                submitted_at=resp.submitted_at,
                answers=ans_list,
            )
        )

    # Compute question stats
    question_stats_list = []
    for q in survey.questions:
        answers = (
            db.query(models.ResponseAnswer)
            .join(models.ResponseAnswer.response)
            .filter(models.Response.survey_id == survey_id)
            .filter(models.ResponseAnswer.question_id == q.id)
            .all()
        )

        total_ans = len(answers)
        ratings = [a.answer_rating for a in answers if a.answer_rating is not None]
        avg_rating = sum(ratings) / len(ratings) if ratings else None

        # rating distribution
        dist = {1: 0, 2: 0, 3: 0, 4: 0, 5: 0}
        for r in ratings:
            if r in dist:
                dist[r] += 1

        comments = [a.answer_text for a in answers if a.answer_text]

        question_stats_list.append(
            schemas.QuestionStats(
                question_id=q.id,
                question_text=q.question_text,
                question_type=q.question_type,
                is_custom=q.is_custom or False,
                category=q.category or "Other",
                average_rating=avg_rating,
                total_responses=total_ans,
                rating_distribution=dist,
                text_responses=comments,
            )
        )

    # Fetch all tokens
    tokens = (
        db.query(models.SurveyToken)
        .filter(models.SurveyToken.survey_id == survey_id)
        .all()
    )
    token_details = []
    for t in tokens:
        token_details.append(
            schemas.SurveyTokenDetails(
                token=t.token,
                employee_name=t.user.name if t.user else "Deleted Employee",
                employee_email=t.user.email if t.user else "Unknown Email",
                is_used=t.is_used,
                sent_at=t.sent_at,
            )
        )

    # Fetch email logs
    email_logs = (
        db.query(models.EmailLog)
        .filter(models.EmailLog.survey_id == survey_id)
        .all()
    )
    email_log_responses = [
        schemas.EmailLogResponse.from_orm(log) for log in email_logs
    ]

    # Calculate overall average rating across all rating questions
    all_ratings = []
    for qs in question_stats_list:
        if qs.average_rating is not None:
            all_ratings.append(qs.average_rating)
    overall_avg = sum(all_ratings) / len(all_ratings) if all_ratings else None

    # Count by department responses
    dept_counts = {}
    for resp in responses:
        dept_counts[resp.department_name] = dept_counts.get(resp.department_name, 0) + 1

    general_stats = {
        "overall_average": overall_avg,
        "department_distribution": dept_counts,
    }

    return schemas.SurveyDashboardDetails(
        survey=survey_resp,
        stats=general_stats,
        question_stats=question_stats_list,
        responses=responses_list,
        tokens=token_details,
        email_logs=email_log_responses,
    )


# EXPORT TO CSV
@router.get("/export/csv/{survey_id}")
def export_survey_csv(survey_id: int, db: Session = Depends(get_db)):
    survey = db.query(models.Survey).filter(models.Survey.id == survey_id).first()
    if not survey:
        raise HTTPException(status_code=404, detail="Survey not found")

    responses = (
        db.query(models.Response)
        .filter(models.Response.survey_id == survey_id)
        .all()
    )

    # Build columns list
    columns = ["Response ID", "Department", "Role/Designation", "Submission Timestamp"]
    question_map = {}  # maps q_id to column index/text
    for q in survey.questions:
        question_text = q.question_text
        columns.append(question_text)
        question_map[q.id] = question_text

    rows = []
    for resp in responses:
        row = {
            "Response ID": resp.id,
            "Department": resp.department_name,
            "Role/Designation": resp.role_name or "N/A",
            "Submission Timestamp": resp.submitted_at.strftime("%Y-%m-%d %H:%M:%S"),
        }

        # Seed nulls for all questions
        for q_text in question_map.values():
            row[q_text] = ""

        for ans in resp.answers:
            q_text = question_map.get(ans.question_id)
            if q_text:
                if ans.answer_rating is not None:
                    row[q_text] = ans.answer_rating
                elif ans.answer_text is not None:
                    row[q_text] = ans.answer_text

        rows.append(row)

    df = pd.DataFrame(rows, columns=columns)

    # Generate CSV stream
    stream = io.StringIO()
    df.to_csv(stream, index=False)
    response = StreamingResponse(
        iter([stream.getvalue()]), media_type="text/csv"
    )
    response.headers[
        "Content-Disposition"
    ] = f"attachment; filename=survey_{survey_id}_responses.csv"
    return response


# EXPORT TO EXCEL
@router.get("/export/excel/{survey_id}")
def export_survey_excel(survey_id: int, db: Session = Depends(get_db)):
    survey = db.query(models.Survey).filter(models.Survey.id == survey_id).first()
    if not survey:
        raise HTTPException(status_code=404, detail="Survey not found")

    responses = (
        db.query(models.Response)
        .filter(models.Response.survey_id == survey_id)
        .all()
    )

    columns = ["Response ID", "Department", "Role/Designation", "Submission Timestamp"]
    question_map = {}
    for q in survey.questions:
        question_text = q.question_text
        columns.append(question_text)
        question_map[q.id] = question_text

    rows = []
    for resp in responses:
        row = {
            "Response ID": resp.id,
            "Department": resp.department_name,
            "Role/Designation": resp.role_name or "N/A",
            "Submission Timestamp": resp.submitted_at.strftime("%Y-%m-%d %H:%M:%S"),
        }

        for q_text in question_map.values():
            row[q_text] = None

        for ans in resp.answers:
            q_text = question_map.get(ans.question_id)
            if q_text:
                if ans.answer_rating is not None:
                    row[q_text] = ans.answer_rating
                elif ans.answer_text is not None:
                    row[q_text] = ans.answer_text

        rows.append(row)

    df = pd.DataFrame(rows, columns=columns)

    # Write to Excel Bytes IO
    buffer = io.BytesIO()
    with pd.ExcelWriter(buffer, engine="openpyxl") as writer:
        df.to_excel(writer, index=False, sheet_name="Responses")

    buffer.seek(0)

    response = StreamingResponse(
        buffer,
        media_type="application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
    )
    response.headers[
        "Content-Disposition"
    ] = f"attachment; filename=survey_{survey_id}_responses.xlsx"
    return response


@router.post("/preview-questions")
def preview_questions(data: dict, db: Session = Depends(get_db)):
    dept_ids = data.get("target_departments", [])
    departments = (
        db.query(models.Department)
        .filter(models.Department.id.in_(dept_ids))
        .all()
    )
    
    tag_names = ["core"]
    for dept in departments:
        tag_names.append(dept.name.lower())
        
    tags = db.query(models.Tag).filter(models.Tag.tag_name.in_(tag_names)).all()
    tag_ids = [t.id for t in tags]
    
    matching_questions = (
        db.query(models.Question)
        .join(models.Question.tags)
        .filter(models.Tag.id.in_(tag_ids))
        .filter(models.Question.is_active == True)
        .filter(models.Question.is_custom == False)
        .distinct()
        .all()
    )
    
    return [
        {"id": q.id, "question_text": q.question_text, "question_type": q.question_type}
        for q in matching_questions
    ]
