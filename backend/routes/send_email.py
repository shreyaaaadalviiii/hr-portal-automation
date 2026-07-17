import base64

from fastapi import APIRouter
from email.mime.text import MIMEText

from google.oauth2.credentials import Credentials
from googleapiclient.discovery import build

router = APIRouter()


def send_single_email(to_email, subject, content):

    creds = Credentials.from_authorized_user_file(
        "token.json",
        ["https://www.googleapis.com/auth/gmail.send"]
    )

    service = build(
        "gmail",
        "v1",
        credentials=creds
    )

    message = MIMEText(content)

    message["to"] = to_email
    message["subject"] = subject

    raw = base64.urlsafe_b64encode(
        message.as_bytes()
    ).decode()

    send_message = (
        service.users()
        .messages()
        .send(
            userId="me",
            body={"raw": raw}
        )
        .execute()
    )

    return send_message


@router.post("/send-email")
def send_email(data: dict):

    result = send_single_email(
        data["to_email"],
        data["subject"],
        data["content"]
    )

    return {
        "message": "Email sent successfully",
        "gmail_id": result["id"]
    }
@router.post("/send-bulk-email")
def send_bulk_email(data: dict):

    success = 0
    failed = 0

    for email in data["emails"]:

        try:

            send_single_email(
                email,
                data["subject"],
                data["content"]
            )

            success += 1

        except Exception:

            failed += 1

    return {
        "total": len(data["emails"]),
        "success": success,
        "failed": failed
    }
