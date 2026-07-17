from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware

from routes.send_email import router as send_router
from routes.templates import router as template_router
from routes.preview import router as preview_router
from routes.oauth import router as oauth_router
from routes.surveys import router as surveys_router
from routes.users import router as users_router

import database
import models

app = FastAPI()


def seed_database(db):
    # 1. Seed Departments
    depts_data = [
        {"name": "Engineering", "description": "Software development and infrastructure"},
        {"name": "Human Resources", "description": "Talent acquisition and operations"},
        {"name": "Sales", "description": "Business development and client accounts"},
        {"name": "Finance", "description": "Accounting and financial planning"},
        {"name": "Marketing", "description": "Brand campaigns and digital outreach"},
    ]
    dept_instances = {}
    for d in depts_data:
        exists = db.query(models.Department).filter(models.Department.name == d["name"]).first()
        if not exists:
            new_dept = models.Department(name=d["name"], description=d["description"])
            db.add(new_dept)
            db.flush()
            dept_instances[d["name"]] = new_dept
        else:
            dept_instances[d["name"]] = exists

    # 2. Seed Roles
    roles_data = [
        {"name": "Software Engineer", "description": "Writes code and builds products"},
        {"name": "Product Manager", "description": "Defines product features and timeline"},
        {"name": "HR Specialist", "description": "Manages hiring and employee relations"},
        {"name": "Sales Representative", "description": "Closes deals and supports clients"},
        {"name": "Financial Analyst", "description": "Manages budgets and audits"},
        {"name": "Marketing Coordinator", "description": "Creates campaign material"},
        {"name": "Engineering Manager", "description": "Leads engineering squads"},
    ]
    role_instances = {}
    for r in roles_data:
        exists = db.query(models.Role).filter(models.Role.name == r["name"]).first()
        if not exists:
            new_role = models.Role(name=r["name"], description=r["description"])
            db.add(new_role)
            db.flush()
            role_instances[r["name"]] = new_role
        else:
            role_instances[r["name"]] = exists

    # 3. Seed Tags
    tags_data = [
        {"tag_name": "core", "tag_type": "core"},
        {"tag_name": "engineering", "tag_type": "department"},
        {"tag_name": "human resources", "tag_type": "department"},
        {"tag_name": "sales", "tag_type": "department"},
        {"tag_name": "finance", "tag_type": "department"},
        {"tag_name": "marketing", "tag_type": "department"},
        {"tag_name": "manager", "tag_type": "designation"},
    ]
    tag_instances = {}
    for t in tags_data:
        exists = db.query(models.Tag).filter(models.Tag.tag_name == t["tag_name"]).first()
        if not exists:
            new_tag = models.Tag(tag_name=t["tag_name"], tag_type=t["tag_type"])
            db.add(new_tag)
            db.flush()
            tag_instances[t["tag_name"]] = new_tag
        else:
            tag_instances[t["tag_name"]] = exists

    # 4. Seed Question Bank
    questions_data = [
        # Core Questions
        {"text": "I have a healthy work-life balance.", "tags": ["core"], "type": "rating"},
        {"text": "My workload is manageable.", "tags": ["core"], "type": "rating"},
        {"text": "I receive appropriate recognition for my work.", "tags": ["core"], "type": "rating"},
        {"text": "My team collaborates effectively.", "tags": ["core"], "type": "rating"},
        {"text": "Communication within the company is transparent.", "tags": ["core"], "type": "rating"},
        {"text": "I see opportunities for career growth here.", "tags": ["core"], "type": "rating"},
        {"text": "I feel supported by my manager.", "tags": ["core"], "type": "rating"},
        {"text": "Overall, I am satisfied with my workplace.", "tags": ["core"], "type": "rating"},
        {"text": "Any additional feedback or suggestions for the company?", "tags": ["core"], "type": "text"},
        
        # Engineering Questions
        {"text": "Sprint planning improves my productivity.", "tags": ["engineering"], "type": "rating"},
        {"text": "Code reviews help improve my work.", "tags": ["engineering"], "type": "rating"},
        {"text": "My team receives adequate technical support.", "tags": ["engineering", "manager"], "type": "rating"},
        
        # Human Resources Questions
        {"text": "Recruitment workload is manageable.", "tags": ["human resources"], "type": "rating"},
        {"text": "The hiring process is efficient.", "tags": ["human resources"], "type": "rating"},
        {"text": "The quality of candidates is high.", "tags": ["human resources"], "type": "rating"},
        
        # Sales Questions
        {"text": "Monthly sales targets are achievable.", "tags": ["sales"], "type": "rating"},
        {"text": "I am satisfied with the sales incentives.", "tags": ["sales"], "type": "rating"},
        {"text": "I feel supported during customer interactions.", "tags": ["sales"], "type": "rating"},
        
        # Finance Questions
        {"text": "Audit workload is manageable.", "tags": ["finance"], "type": "rating"},
        {"text": "Reporting deadlines are realistic.", "tags": ["finance"], "type": "rating"},
        {"text": "The financial software we use is easy to navigate.", "tags": ["finance"], "type": "rating"},
        
        # Marketing Questions
        {"text": "We have sufficient resources for marketing campaigns.", "tags": ["marketing"], "type": "rating"},
        {"text": "I have enough creative freedom in my role.", "tags": ["marketing"], "type": "rating"},
        {"text": "The marketing tools we use are effective.", "tags": ["marketing"], "type": "rating"},
    ]
    for q in questions_data:
        exists = db.query(models.Question).filter(models.Question.question_text == q["text"]).first()
        if not exists:
            new_question = models.Question(question_text=q["text"], question_type=q["type"])
            for t_name in q["tags"]:
                if t_name in tag_instances:
                    new_question.tags.append(tag_instances[t_name])
            db.add(new_question)

    # 5. Seed Users (Employees)
    users_data = [
        {"name": "John Doe", "email": "shreyd05@gmail.com", "dept": "Engineering", "role": "Software Engineer"},
        {"name": "Jane Smith", "email": "n9987094706@gmail.com", "dept": "Engineering", "role": "Product Manager"},
        {"name": "Alice Johnson", "email": "shikshaproject13@gmail.com", "dept": "Human Resources", "role": "HR Specialist"},
        {"name": "Bob Brown", "email": "shreyd05@gmail.com", "dept": "Sales", "role": "Sales Representative"},
        {"name": "Charlie Davis", "email": "n9987094706@gmail.com", "dept": "Marketing", "role": "Marketing Coordinator"},
        {"name": "Eve White", "email": "shikshaproject13@gmail.com", "dept": "Finance", "role": "Financial Analyst"},
        {"name": "Frank Manager", "email": "shreyd05@gmail.com", "dept": "Engineering", "role": "Engineering Manager"},
    ]
    for u in users_data:
        exists = db.query(models.User).filter(models.User.email == u["email"]).first()
        if not exists:
            new_user = models.User(
                name=u["name"],
                email=u["email"],
                department_id=dept_instances[u["dept"]].id,
                role_id=role_instances[u["role"]].id,
                is_active=True,
            )
            db.add(new_user)
            
    db.commit()


def run_migrations(db):
    try:
        # Check if columns exist
        db.execute("SELECT is_custom, survey_id, category FROM questions LIMIT 1")
    except Exception:
        print("Migrating questions table to add custom question columns...")
        try:
            db.execute("ALTER TABLE questions ADD COLUMN is_custom BOOLEAN DEFAULT 0")
            db.execute("ALTER TABLE questions ADD COLUMN survey_id INTEGER REFERENCES surveys(id) ON DELETE CASCADE")
            db.execute("ALTER TABLE questions ADD COLUMN category VARCHAR")
            db.commit()
            print("Migration completed successfully.")
        except Exception as e:
            print(f"Error during migration: {str(e)}")
            db.rollback()


@app.on_event("startup")
def on_startup():
    # Auto create tables
    models.Base.metadata.create_all(bind=database.engine)
    
    # Auto seed database if empty
    db = database.SessionLocal()
    try:
        # Run database migrations
        run_migrations(db)
        
        if db.query(models.Tag).count() == 0:
            print("Seeding database with default questions, tags, and employees...")
            seed_database(db)
            print("Database seeding completed.")
    except Exception as e:
        print(f"Error seeding database: {str(e)}")
    finally:
        db.close()


@app.get("/")
def home():
    return {
        "message": "Email Automation & Surveys API Running"
    }

# CORS Configuration
app.add_middleware(
    CORSMiddleware,
    allow_origins=[
        "http://localhost:5173",
        "http://127.0.0.1:5173",
    ],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

app.include_router(template_router)
app.include_router(preview_router)
app.include_router(oauth_router)
app.include_router(send_router)
app.include_router(surveys_router)
app.include_router(users_router)

