import csv
import io
import re
from typing import List
from fastapi import APIRouter, Depends, HTTPException, UploadFile, File, status
from fastapi.responses import StreamingResponse
from sqlalchemy.orm import Session

from database import get_db
import models
import schemas

router = APIRouter(tags=["users"])

EMAIL_REGEX = r"(^[a-zA-Z0-9_.+-]+@[a-zA-Z0-9-]+\.[a-zA-Z0-9-.]+$)"

def validate_email_format(email: str):
    if not re.match(EMAIL_REGEX, email):
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Invalid email format"
        )

@router.get("/users", response_model=List[schemas.UserDetail])
def get_users(db: Session = Depends(get_db)):
    users = db.query(models.User).all()
    res = []
    for u in users:
        res.append({
            "id": u.id,
            "name": u.name,
            "email": u.email,
            "department_id": u.department_id,
            "department": u.department.name if u.department else "N/A",
            "role_id": u.role_id,
            "role": u.role.name if u.role else "N/A",
            "is_active": u.is_active
        })
    return res

@router.post("/users", response_model=schemas.UserDetail)
def create_user(user_data: schemas.UserCreateInput, db: Session = Depends(get_db)):
    validate_email_format(user_data.email)
    
    # Check for duplicate email
    duplicate = db.query(models.User).filter(models.User.email == user_data.email).first()
    if duplicate:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Email already exists"
        )
        
    # Verify department exists
    dept = db.query(models.Department).filter(models.Department.id == user_data.department_id).first()
    if not dept:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Department not found"
        )
        
    # Verify role exists
    role = db.query(models.Role).filter(models.Role.id == user_data.role_id).first()
    if not role:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Role not found"
        )
        
    new_user = models.User(
        name=user_data.name,
        email=user_data.email,
        department_id=user_data.department_id,
        role_id=user_data.role_id,
        is_active=True
    )
    db.add(new_user)
    db.commit()
    db.refresh(new_user)
    
    return {
        "id": new_user.id,
        "name": new_user.name,
        "email": new_user.email,
        "department_id": new_user.department_id,
        "department": new_user.department.name,
        "role_id": new_user.role_id,
        "role": new_user.role.name,
        "is_active": new_user.is_active
    }

@router.put("/users/{id}", response_model=schemas.UserDetail)
def update_user(id: int, user_data: schemas.UserUpdateInput, db: Session = Depends(get_db)):
    user = db.query(models.User).filter(models.User.id == id).first()
    if not user:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="User not found"
        )
        
    validate_email_format(user_data.email)
    
    # Check for duplicate email (excluding current user)
    duplicate = db.query(models.User).filter(
        models.User.email == user_data.email,
        models.User.id != id
    ).first()
    if duplicate:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Email already exists"
        )
        
    # Verify department exists
    dept = db.query(models.Department).filter(models.Department.id == user_data.department_id).first()
    if not dept:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Department not found"
        )
        
    # Verify role exists
    role = db.query(models.Role).filter(models.Role.id == user_data.role_id).first()
    if not role:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Role not found"
        )
        
    user.name = user_data.name
    user.email = user_data.email
    user.department_id = user_data.department_id
    user.role_id = user_data.role_id
    user.is_active = user_data.is_active
    
    db.commit()
    db.refresh(user)
    
    return {
        "id": user.id,
        "name": user.name,
        "email": user.email,
        "department_id": user.department_id,
        "department": user.department.name,
        "role_id": user.role_id,
        "role": user.role.name,
        "is_active": user.is_active
    }

@router.delete("/users/{id}")
def delete_user(id: int, db: Session = Depends(get_db)):
    user = db.query(models.User).filter(models.User.id == id).first()
    if not user:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="User not found"
        )
        
    # Check if the employee has already answered surveys
    has_answered = db.query(models.SurveyToken).filter(
        models.SurveyToken.user_id == id,
        models.SurveyToken.is_used == True
    ).first() is not None
    
    if has_answered:
        user.is_active = False
        db.commit()
        return {
            "message": "Employee deactivated successfully",
            "deactivated": True
        }
    else:
        db.delete(user)
        db.commit()
        return {
            "message": "Employee deleted successfully",
            "deactivated": False
        }

@router.get("/departments", response_model=List[schemas.DepartmentResponse])
def get_departments(db: Session = Depends(get_db)):
    return db.query(models.Department).all()

@router.get("/roles", response_model=List[schemas.RoleResponse])
def get_roles(db: Session = Depends(get_db)):
    return db.query(models.Role).all()

@router.post("/users/import/csv")
async def import_users_csv(file: UploadFile = File(...), db: Session = Depends(get_db)):
    try:
        contents = await file.read()
        decoded = contents.decode("utf-8")
        stream = io.StringIO(decoded)
        # Handle potential BOM (Byte Order Mark) in UTF-8
        if decoded.startswith('\ufeff'):
            stream = io.StringIO(decoded[1:])
        reader = csv.DictReader(stream)
    except Exception as e:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail=f"Failed to read CSV file: {str(e)}"
        )
        
    imported = 0
    duplicates = 0
    errors = 0
    
    for row in reader:
        # Expected headers: Name, Email, Department, Role
        row = {k.strip(): v.strip() for k, v in row.items() if k}
        name = row.get("Name")
        email = row.get("Email")
        dept_name = row.get("Department")
        role_name = row.get("Role")
        
        if not name or not email or not dept_name or not role_name:
            errors += 1
            continue
            
        # Validate email format
        try:
            validate_email_format(email)
        except Exception:
            errors += 1
            continue
            
        # Check if email duplicate
        exists = db.query(models.User).filter(models.User.email == email).first()
        if exists:
            duplicates += 1
            continue
            
        # Get or create department
        dept = db.query(models.Department).filter(models.Department.name == dept_name).first()
        if not dept:
            dept = models.Department(name=dept_name, description=f"Department for {dept_name}")
            db.add(dept)
            db.flush()
            
        # Get or create role
        role = db.query(models.Role).filter(models.Role.name == role_name).first()
        if not role:
            role = models.Role(name=role_name, description=f"Role for {role_name}")
            db.add(role)
            db.flush()
            
        # Create user
        new_user = models.User(
            name=name,
            email=email,
            department_id=dept.id,
            role_id=role.id,
            is_active=True
        )
        db.add(new_user)
        imported += 1
        
    db.commit()
    return {
        "imported": imported,
        "duplicates": duplicates,
        "errors": errors,
        "total": imported + duplicates + errors
    }

@router.get("/users/export/csv")
def export_users_csv(db: Session = Depends(get_db)):
    users = db.query(models.User).all()
    
    stream = io.StringIO()
    writer = csv.writer(stream)
    writer.writerow(["Name", "Email", "Department", "Role", "Status"])
    
    for u in users:
        writer.writerow([
            u.name,
            u.email,
            u.department.name if u.department else "N/A",
            u.role.name if u.role else "N/A",
            "Active" if u.is_active else "Inactive"
        ])
        
    response = StreamingResponse(
        iter([stream.getvalue()]), media_type="text/csv"
    )
    response.headers[
        "Content-Disposition"
    ] = "attachment; filename=employees_export.csv"
    return response
