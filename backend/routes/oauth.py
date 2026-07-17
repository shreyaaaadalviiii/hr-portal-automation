from fastapi import APIRouter, Request
from gmail.auth import flow

router = APIRouter()

@router.get("/auth/login")
def login():

    authorization_url, state = flow.authorization_url(
        access_type="offline",
        prompt="consent"
    )

    return {
        "auth_url": authorization_url
    }

@router.get("/auth/callback")
async def callback(request: Request):

    authorization_response = str(request.url)

    flow.fetch_token(
        authorization_response=authorization_response
    )

    credentials = flow.credentials

    with open("token.json", "w") as token:
        token.write(credentials.to_json())

    return {
        "message": "Authentication successful",
        "token_exists": True
    }