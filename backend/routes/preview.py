import datetime
from fastapi import APIRouter, HTTPException
from pydantic import BaseModel
from routes.templates import templates

router = APIRouter()

class PreviewRequest(BaseModel):
    template_id: int
    recipient_name: str
    reason: str

@router.post("/preview")
def generate_preview(data: PreviewRequest):
    # Find the matching template
    target_template = None
    for t in templates:
        if t["id"] == data.template_id:
            target_template = t
            break
            
    if not target_template:
        raise HTTPException(status_code=404, detail="Template not found")
        
    # Standard metadata placeholders
    current_date = datetime.date.today().strftime("%B %d, %Y")
    company_name = "Apex Solutions Inc."
    
    subject = target_template["subject"]
    body = target_template["body_template"]
    
    # Replacement mapping
    replacements = {
        "{{recipient_name}}": data.recipient_name,
        "{{reason}}": data.reason,
        "{{date}}": current_date,
        "{{company_name}}": company_name
    }
    
    # Process placeholders
    for key, val in replacements.items():
        subject = subject.replace(key, val)
        body = body.replace(key, val)
        
    return {
        "subject": subject,
        "body": body
    }