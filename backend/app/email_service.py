"""Email service using smtplib — compatible with Apple Mail (iCloud SMTP)."""
import smtplib
import ssl
from email.mime.multipart import MIMEMultipart
from email.mime.text import MIMEText
from typing import Optional

from sqlalchemy.orm import Session

from app.models.notification import NotificationSettings


def _get_settings(db: Session) -> Optional[NotificationSettings]:
    return db.query(NotificationSettings).first()


def _build_message(
    from_email: str,
    to_emails: list[str],
    subject: str,
    html_body: str,
) -> MIMEMultipart:
    msg = MIMEMultipart("alternative")
    msg["Subject"] = subject
    msg["From"] = from_email
    msg["To"] = ", ".join(to_emails)
    msg.attach(MIMEText(html_body, "html"))
    return msg


def _send(settings: NotificationSettings, subject: str, html_body: str) -> None:
    to_list = [e.strip() for e in settings.notify_to.split(",") if e.strip()]
    if not to_list:
        raise ValueError("No recipient email addresses configured")

    msg = _build_message(settings.from_email, to_list, subject, html_body)

    context = ssl.create_default_context()
    with smtplib.SMTP(settings.smtp_host, settings.smtp_port, timeout=15) as smtp:
        if settings.smtp_use_tls:
            smtp.starttls(context=context)
        if settings.smtp_username and settings.smtp_password:
            smtp.login(settings.smtp_username, settings.smtp_password)
        smtp.sendmail(settings.from_email, to_list, msg.as_string())


def send_test_email(db: Session) -> None:
    settings = _get_settings(db)
    if not settings or not settings.enabled:
        raise ValueError("Email notifications are not enabled")

    html = """
    <h2>ThinkMMS — Test Email</h2>
    <p>Your Apple Mail integration is working correctly.</p>
    <p>You will receive notifications for asset events as configured.</p>
    """
    _send(settings, "ThinkMMS — Test Email", html)


def send_checkout_notification(db: Session, asset_tag: str, assigned_to: str, department: Optional[str]) -> None:
    settings = _get_settings(db)
    if not settings or not settings.enabled or not settings.notify_on_checkout:
        return

    dept_line = f"<p><strong>Department:</strong> {department}</p>" if department else ""
    html = f"""
    <h2>Asset Checked Out</h2>
    <p><strong>Asset:</strong> {asset_tag}</p>
    <p><strong>Assigned to:</strong> {assigned_to}</p>
    {dept_line}
    <hr>
    <p style="color:#666;font-size:12px;">ThinkMMS IT Asset Management</p>
    """
    _send(settings, f"Asset Checked Out — {asset_tag}", html)


def send_checkin_notification(db: Session, asset_tag: str, previously_assigned_to: Optional[str]) -> None:
    settings = _get_settings(db)
    if not settings or not settings.enabled or not settings.notify_on_checkin:
        return

    prev_line = f"<p><strong>Previously assigned to:</strong> {previously_assigned_to}</p>" if previously_assigned_to else ""
    html = f"""
    <h2>Asset Checked In</h2>
    <p><strong>Asset:</strong> {asset_tag}</p>
    {prev_line}
    <p>The asset is now available.</p>
    <hr>
    <p style="color:#666;font-size:12px;">ThinkMMS IT Asset Management</p>
    """
    _send(settings, f"Asset Checked In — {asset_tag}", html)


def send_warranty_digest(db: Session, assets: list) -> None:
    settings = _get_settings(db)
    if not settings or not settings.enabled or not settings.notify_warranty_alerts:
        return
    if not assets:
        return

    rows = "".join(
        f"<tr>"
        f"<td style='padding:6px 12px;border-bottom:1px solid #eee'>{a.asset_tag}</td>"
        f"<td style='padding:6px 12px;border-bottom:1px solid #eee'>{a.make or ''} {a.model or ''}</td>"
        f"<td style='padding:6px 12px;border-bottom:1px solid #eee'>{a.assigned_to or '—'}</td>"
        f"<td style='padding:6px 12px;border-bottom:1px solid #eee'>{a.warranty_expiry}</td>"
        f"</tr>"
        for a in assets
    )

    html = f"""
    <h2>Warranty Alert — {len(assets)} asset(s) expiring soon</h2>
    <table style='border-collapse:collapse;width:100%;font-family:sans-serif;font-size:14px'>
      <thead>
        <tr style='background:#f5f5f5'>
          <th style='padding:8px 12px;text-align:left'>Asset Tag</th>
          <th style='padding:8px 12px;text-align:left'>Device</th>
          <th style='padding:8px 12px;text-align:left'>Assigned To</th>
          <th style='padding:8px 12px;text-align:left'>Warranty Expiry</th>
        </tr>
      </thead>
      <tbody>{rows}</tbody>
    </table>
    <hr>
    <p style="color:#666;font-size:12px;">ThinkMMS IT Asset Management</p>
    """
    _send(settings, f"ThinkMMS — Warranty Alert ({len(assets)} assets)", html)
