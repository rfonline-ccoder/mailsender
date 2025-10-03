from fastapi import APIRouter, Depends, HTTPException, Request
from fastapi.responses import RedirectResponse
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy import select
import os
import msal
from datetime import datetime, timezone

from backend.auth import get_current_user_id
from backend.db import get_session
from backend.orm_models import OAuthTokenORM

router = APIRouter(prefix="/api/outlook", tags=["outlook"])


def _get_msal_app() -> msal.ConfidentialClientApplication:
    client_id = os.getenv("OUTLOOK_CLIENT_ID")
    client_secret = os.getenv("OUTLOOK_CLIENT_SECRET")
    tenant = os.getenv("OUTLOOK_TENANT", "common")
    if not client_id or not client_secret:
        raise HTTPException(status_code=500, detail="Outlook OAuth not configured")
    authority = f"https://login.microsoftonline.com/{tenant}"
    return msal.ConfidentialClientApplication(client_id, authority=authority, client_credential=client_secret)


@router.get("/login")
async def outlook_login(request: Request):
    app = _get_msal_app()
    redirect_uri = os.getenv("OUTLOOK_REDIRECT_URI")
    scopes = ["offline_access", "https://graph.microsoft.com/Mail.Read", "https://graph.microsoft.com/Mail.Send"]
    auth_url = app.get_authorization_request_url(scopes=scopes, redirect_uri=redirect_uri, prompt="select_account")
    return RedirectResponse(auth_url)


@router.get("/callback")
async def outlook_callback(request: Request, code: str, state: str = None, user_id: str = Depends(get_current_user_id), session: AsyncSession = Depends(get_session)):
    app = _get_msal_app()
    redirect_uri = os.getenv("OUTLOOK_REDIRECT_URI")
    result = app.acquire_token_by_authorization_code(code, scopes=["offline_access", "https://graph.microsoft.com/Mail.Read", "https://graph.microsoft.com/Mail.Send"], redirect_uri=redirect_uri)
    if "access_token" not in result:
        raise HTTPException(status_code=400, detail=f"OAuth failed: {result.get('error_description')}")

    access = result["access_token"]
    refresh = result.get("refresh_token")
    expires_in = result.get("expires_in")
    expires_at = datetime.now(timezone.utc)
    if expires_in:
        expires_at = datetime.fromtimestamp(datetime.now(timezone.utc).timestamp() + int(expires_in), tz=timezone.utc)

    # Fetch user email via Graph me endpoint
    import requests
    resp = requests.get("https://graph.microsoft.com/v1.0/me", headers={"Authorization": f"Bearer {access}"})
    if resp.status_code != 200:
        raise HTTPException(status_code=400, detail="Failed to read profile from Graph")
    profile = resp.json()
    email = profile.get("mail") or profile.get("userPrincipalName")

    token = OAuthTokenORM(
        user_id=user_id,
        provider="outlook",
        account_email=email,
        access_token=access,
        refresh_token=refresh,
        expires_at=expires_at,
    )
    session.add(token)
    await session.commit()
    return {"status": "connected", "email": email}


