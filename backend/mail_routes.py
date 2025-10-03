from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy import select
import smtplib
import ssl
import email.utils
from email.mime.text import MIMEText

from backend.db import get_session
from backend.orm_models import MailAccountORM
from backend.models import MailAccountCreate, MailAccountResponse
from backend.auth import get_current_user_id
from backend.tools.crypto import encrypt_text, decrypt_text
from imapclient import IMAPClient

router = APIRouter(prefix="/api/mail", tags=["mail"])


@router.post("/accounts", response_model=MailAccountResponse)
async def create_account(
    data: MailAccountCreate,
    user_id: str = Depends(get_current_user_id),
    session: AsyncSession = Depends(get_session),
):
    acc = MailAccountORM(
        user_id=user_id,
        email=str(data.email),
        display_name=data.display_name,
        username=data.username,
        password=encrypt_text(data.password),
        imap_host=data.imap_host,
        imap_port=data.imap_port,
        imap_ssl=bool(data.imap_ssl) if data.imap_ssl is not None else True,
        smtp_host=data.smtp_host,
        smtp_port=int(data.smtp_port),
        smtp_starttls=bool(data.smtp_starttls) if data.smtp_starttls is not None else True,
    )
    session.add(acc)
    await session.commit()
    await session.refresh(acc)
    return MailAccountResponse(
        id=acc.id,
        email=acc.email,
        display_name=acc.display_name,
        username=acc.username,
        imap_host=acc.imap_host,
        imap_port=acc.imap_port,
        imap_ssl=acc.imap_ssl,
        smtp_host=acc.smtp_host,
        smtp_port=acc.smtp_port,
        smtp_starttls=acc.smtp_starttls,
        created_at=acc.created_at,
    )


@router.post("/send")
async def send_mail(
    account_id: str,
    to_email: str,
    subject: str,
    body: str,
    user_id: str = Depends(get_current_user_id),
    session: AsyncSession = Depends(get_session),
):
    result = await session.execute(
        select(MailAccountORM).where(MailAccountORM.id == account_id, MailAccountORM.user_id == user_id)
    )
    acc = result.scalar_one_or_none()
    if not acc:
        raise HTTPException(status_code=404, detail="Mail account not found")

    msg = MIMEText(body, _charset="utf-8")
    from_addr = acc.email
    if acc.display_name:
        msg["From"] = email.utils.formataddr((acc.display_name, from_addr))
    else:
        msg["From"] = from_addr
    msg["To"] = to_email
    msg["Subject"] = subject

    context = ssl.create_default_context()

    if acc.smtp_port == 465 and not acc.smtp_starttls:
        with smtplib.SMTP_SSL(acc.smtp_host, acc.smtp_port, context=context) as server:
            server.login(acc.username, acc.password)
            server.sendmail(from_addr, [to_email], msg.as_string())
    else:
        with smtplib.SMTP(acc.smtp_host, acc.smtp_port) as server:
            if acc.smtp_starttls:
                server.starttls(context=context)
            server.login(acc.username, acc.password)
            server.sendmail(from_addr, [to_email], msg.as_string())

    return {"status": "sent"}


@router.get("/accounts")
async def list_accounts(
    user_id: str = Depends(get_current_user_id),
    session: AsyncSession = Depends(get_session),
):
    result = await session.execute(select(MailAccountORM).where(MailAccountORM.user_id == user_id))
    accounts = result.scalars().all()
    return [
        {
            "id": a.id,
            "email": a.email,
            "display_name": a.display_name,
            "username": a.username,
            "imap_host": a.imap_host,
            "imap_port": a.imap_port,
            "imap_ssl": a.imap_ssl,
            "smtp_host": a.smtp_host,
            "smtp_port": a.smtp_port,
            "smtp_starttls": a.smtp_starttls,
            "last_sync_at": a.last_sync_at,
        }
        for a in accounts
    ]


@router.post("/accounts/test")
async def test_account(
    account_id: str,
    user_id: str = Depends(get_current_user_id),
    session: AsyncSession = Depends(get_session),
):
    result = await session.execute(
        select(MailAccountORM).where(MailAccountORM.id == account_id, MailAccountORM.user_id == user_id)
    )
    acc = result.scalar_one_or_none()
    if not acc:
        raise HTTPException(status_code=404, detail="Mail account not found")

    pwd = decrypt_text(acc.password)

    # Test SMTP
    context = ssl.create_default_context()
    try:
        if acc.smtp_port == 465 and not acc.smtp_starttls:
            with smtplib.SMTP_SSL(acc.smtp_host, acc.smtp_port, context=context) as server:
                server.login(acc.username, pwd)
        else:
            with smtplib.SMTP(acc.smtp_host, acc.smtp_port) as server:
                if acc.smtp_starttls:
                    server.starttls(context=context)
                server.login(acc.username, pwd)
    except Exception as e:
        raise HTTPException(status_code=400, detail=f"SMTP failed: {e}")

    # Test IMAP (if provided)
    if acc.imap_host and acc.imap_port:
        try:
            if acc.imap_ssl:
                with IMAPClient(host=acc.imap_host, port=acc.imap_port, ssl=True) as client:
                    client.login(acc.username, pwd)
                    client.select_folder('INBOX')
            else:
                with IMAPClient(host=acc.imap_host, port=acc.imap_port, ssl=False) as client:
                    client.starttls()
                    client.login(acc.username, pwd)
                    client.select_folder('INBOX')
        except Exception as e:
            raise HTTPException(status_code=400, detail=f"IMAP failed: {e}")

    return {"status": "ok"}


@router.post("/fetch")
async def fetch_mail(
    account_id: str,
    limit: int = 50,
    user_id: str = Depends(get_current_user_id),
    session: AsyncSession = Depends(get_session),
):
    from backend.orm_models import EmailORM
    from sqlalchemy import insert
    import json
    from datetime import datetime as dt

    result = await session.execute(
        select(MailAccountORM).where(MailAccountORM.id == account_id, MailAccountORM.user_id == user_id)
    )
    acc = result.scalar_one_or_none()
    if not acc:
        raise HTTPException(status_code=404, detail="Mail account not found")

    pwd = decrypt_text(acc.password)

    fetched = 0
    if not acc.imap_host or not acc.imap_port:
        raise HTTPException(status_code=400, detail="IMAP settings not configured")

    if acc.imap_ssl:
        client = IMAPClient(host=acc.imap_host, port=acc.imap_port, ssl=True)
    else:
        client = IMAPClient(host=acc.imap_host, port=acc.imap_port, ssl=False)
    try:
        if not acc.imap_ssl:
            client.starttls()
        client.login(acc.username, pwd)
        client.select_folder('INBOX')
        messages = client.search(['NOT', 'DELETED'])
        messages = list(messages)[-limit:]
        for uid in messages:
            msg = client.fetch([uid], ['ENVELOPE', 'RFC822.SIZE'])
            env = msg[uid][b'ENVELOPE']
            subject = env.subject.decode('utf-8', errors='ignore') if env.subject else '(no subject)'
            from_name = subject  # placeholder: IMAP envelope parsing for names can be extended
            from_email = env.from_[0].mailbox.decode() + '@' + env.from_[0].host.decode() if env.from_ else acc.email
            dt_val = env.date or dt.utcnow()
            email_row = EmailORM(
                from_email=from_email,
                from_name=from_name,
                to_email=acc.email,
                to_name=None,
                subject=subject,
                body="",
                folder="inbox",
                is_read=False,
                is_important=False,
                attachments=json.dumps([]),
                user_id=user_id,
            )
            session.add(email_row)
            fetched += 1
        acc.last_sync_at = dt.utcnow()
        await session.commit()
    finally:
        try:
            client.logout()
        except Exception:
            pass

    return {"fetched": fetched}


