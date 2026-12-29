"""Sends email over SMTP. Locally, Mailpit catches everything at http://localhost:8025"""

import asyncio
import smtplib
from email.message import EmailMessage

from app.core.config import settings

TIMEOUT_SECONDS = 10


class Mailer:
    async def send(self, to: str, subject: str, text: str) -> None:
        message = EmailMessage()
        message["From"] = settings.smtp_from
        message["To"] = to
        message["Subject"] = subject
        message.set_content(text)
        # smtplib blocks, so it runs in a thread.
        await asyncio.to_thread(self.send_blocking, message)

    def send_blocking(self, message: EmailMessage) -> None:
        with smtplib.SMTP(
            settings.smtp_host, settings.smtp_port, timeout=TIMEOUT_SECONDS
        ) as server:
            if settings.smtp_starttls:
                server.starttls()
            if settings.smtp_username is not None and settings.smtp_password is not None:
                server.login(settings.smtp_username, settings.smtp_password.get_secret_value())
            server.send_message(message)
