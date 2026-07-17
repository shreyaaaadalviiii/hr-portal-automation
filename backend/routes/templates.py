from fastapi import APIRouter

router = APIRouter()

templates = [
    {
        "id": 1,
        "name": "Job Termination",
        "subject": "Employment Termination Notice",
        "body_template": (
            "Dear {{recipient_name}},\n\n"
            "We regret to inform you that your employment with {{company_name}} is being terminated, effective {{date}}.\n\n"
            "This decision has been made due to the following reason:\n"
            "{{reason}}\n\n"
            "Please coordinate with the HR Department to finalize your exit procedures, settle outstanding dues, and return all company-owned assets.\n\n"
            "We thank you for your contributions during your tenure and wish you the best in your future endeavors.\n\n"
            "Regards,\n"
            "HR Operations Team\n"
            "{{company_name}}"
        )
    },
    {
        "id": 2,
        "name": "Leave Notification",
        "subject": "Leave of Absence Notification - {{recipient_name}}",
        "body_template": (
            "Dear {{recipient_name}},\n\n"
            "We are writing to formally confirm your scheduled leave of absence from {{company_name}}, which has been registered in the system on {{date}}.\n\n"
            "The details and approved guidelines regarding your leave period are noted below:\n"
            "{{reason}}\n\n"
            "Please ensure that all current project files are updated and that a proper hand-over of your primary responsibilities is completed prior to your departure.\n\n"
            "If you have any questions or require modifications to your leave period, please contact HR Leave Operations.\n\n"
            "Regards,\n"
            "HR Operations Team\n"
            "{{company_name}}"
        )
    },
    {
        "id": 3,
        "name": "Policy Update",
        "subject": "Notification of Company Policy Update: Ref. {{date}}",
        "body_template": (
            "Dear {{recipient_name}},\n\n"
            "Please be advised that {{company_name}} is implementing an update to our official company policies, effective {{date}}.\n\n"
            "The policy updates concern the following key details and areas:\n"
            "{{reason}}\n\n"
            "It is the responsibility of all employees to review these updates and align their daily operations accordingly. You can access the complete updated handbook on the company intranet portal.\n\n"
            "Thank you for your cooperation and dedication to maintaining our company standards.\n\n"
            "Regards,\n"
            "Compliance & HR Team\n"
            "{{company_name}}"
        )
    },
    {
        "id": 4,
        "name": "Promotion Announcement",
        "subject": "Promotion Announcement: Congratulations to {{recipient_name}}!",
        "body_template": (
            "Dear {{recipient_name}},\n\n"
            "We are thrilled to announce your official promotion within {{company_name}}, effective {{date}}.\n\n"
            "This advancement is in recognition of your outstanding performance, dedication, and leadership contributions:\n"
            "{{reason}}\n\n"
            "We appreciate your hard work and look forward to seeing your continued success in this new capacity. Please join us in celebrating this wonderful milestone!\n\n"
            "Regards,\n"
            "Executive Leadership Team\n"
            "{{company_name}}"
        )
    },
    {
        "id": 5,
        "name": "Performance Improvement Notice",
        "subject": "Notification of Performance Improvement Plan (PIP)",
        "body_template": (
            "Dear {{recipient_name}},\n\n"
            "This letter serves as official notification that you are being placed on a Performance Improvement Plan (PIP) at {{company_name}}, starting {{date}}.\n\n"
            "This action is being taken to address the following performance concerns and expectations:\n"
            "{{reason}}\n\n"
            "Over the course of the next 30 days, we expect to see significant, sustained progress in the areas outlined. Your supervisor will meet with you weekly to review your progress and provide guidance.\n\n"
            "Failure to meet and sustain the expected level of performance may lead to further disciplinary action, up to and including termination.\n\n"
            "Regards,\n"
            "HR Operations Team\n"
            "{{company_name}}"
        )
    }
]

@router.get("/templates")
def get_templates():
    return templates

@router.get("/template/{template_id}")
def get_template(template_id: int):
    for template in templates:
        if template["id"] == template_id:
            return template
    return {"error": "Template not found"}