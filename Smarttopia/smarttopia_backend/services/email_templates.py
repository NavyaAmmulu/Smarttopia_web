from datetime import datetime, timezone

from utils.validators import escape_html


def _nl2br_escaped(text: str) -> str:
    return escape_html(text or "").replace("\n", "<br />")


def _render_base_template(
    preheader: str,
    title: str,
    subtitle: str,
    body_html: str,
    cta_label: str | None = None,
    cta_url: str | None = None,
    footer_note: str | None = None,
    app_name: str = "Smarttopia EduTech",
    support_email: str | None = None,
) -> str:
    safe_app = escape_html(app_name)
    safe_preheader = escape_html(preheader)
    safe_title = escape_html(title)
    safe_subtitle = escape_html(subtitle)
    year = datetime.now(timezone.utc).year

    cta_block = ""
    if cta_label and cta_url:
        safe_cta_label = escape_html(cta_label)
        safe_cta_url = escape_html(cta_url)
        cta_block = f"""
        <table role="presentation" cellspacing="0" cellpadding="0" border="0" style="margin: 26px 0 10px;">
          <tr>
            <td style="border-radius: 10px; background-color: #2563eb;">
              <a href="{safe_cta_url}" target="_blank" rel="noopener noreferrer"
                 style="display: inline-block; padding: 13px 26px; font-family: 'Segoe UI', Arial, sans-serif; font-size: 14px; font-weight: 700; color: #ffffff; text-decoration: none; border-radius: 10px;">
                {safe_cta_label}
              </a>
            </td>
          </tr>
        </table>
        """

    support_line = ""
    if support_email:
        safe_support = escape_html(support_email)
        support_line = f' Need help? Reach us at <a href="mailto:{safe_support}" style="color: #2563eb; text-decoration: none;">{safe_support}</a>.'

    safe_footer_note = escape_html(
        footer_note or f"You received this email because of your activity on {app_name}."
    )

    return f"""<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>{safe_title}</title>
  <style>
    @media only screen and (max-width: 620px) {{
      .email-container {{ width: 100% !important; border-radius: 0 !important; }}
      .email-padding {{ padding: 24px 18px !important; }}
      .email-header {{ padding: 24px 18px !important; }}
    }}
  </style>
</head>
<body style="margin: 0; padding: 0; background-color: #f1f5f9; font-family: 'Segoe UI', Inter, Arial, sans-serif; color: #0f172a; -webkit-font-smoothing: antialiased;">
  <div style="display: none; max-height: 0; overflow: hidden; opacity: 0;">{safe_preheader}</div>
  <table role="presentation" width="100%" cellspacing="0" cellpadding="0" border="0" style="background-color: #f1f5f9; padding: 28px 12px;">
    <tr>
      <td align="center">
        <table role="presentation" class="email-container" width="600" cellspacing="0" cellpadding="0" border="0"
               style="max-width: 600px; width: 100%; background-color: #ffffff; border-radius: 16px; overflow: hidden; border: 1px solid #e2e8f0; box-shadow: 0 10px 30px rgba(15, 23, 42, 0.06);">
          <tr>
            <td class="email-header" style="background: linear-gradient(135deg, #1e3a8a 0%, #2563eb 100%); background-color: #2563eb; padding: 28px 32px; color: #ffffff;">
              <div style="font-size: 12px; font-weight: 700; letter-spacing: 1.4px; text-transform: uppercase; color: #bfdbfe; margin-bottom: 8px;">
                {safe_app}
              </div>
              <h1 style="margin: 0; font-size: 22px; line-height: 1.3; font-weight: 800; color: #ffffff;">
                {safe_title}
              </h1>
              <p style="margin: 6px 0 0; font-size: 14px; line-height: 1.5; color: #dbeafe;">
                {safe_subtitle}
              </p>
            </td>
          </tr>
          <tr>
            <td class="email-padding" style="padding: 32px; font-size: 15px; line-height: 1.7; color: #334155;">
              {body_html}
              {cta_block}
            </td>
          </tr>
          <tr>
            <td style="background-color: #f8fafc; border-top: 1px solid #e2e8f0; padding: 20px 32px; font-size: 12px; line-height: 1.6; color: #64748b;">
              <p style="margin: 0 0 6px;">{safe_footer_note}{support_line}</p>
              <p style="margin: 0; color: #94a3b8;">&copy; {year} {safe_app} Private Limited. All rights reserved.</p>
            </td>
          </tr>
        </table>
      </td>
    </tr>
  </table>
</body>
</html>"""


def build_registration_confirmation_email(
    user_name: str,
    user_email: str,
    login_url: str,
    courses_url: str,
    support_email: str | None = None,
    app_name: str = "Smarttopia EduTech",
):
    safe_name = escape_html(user_name)
    safe_email = escape_html(user_email)
    safe_courses_url = escape_html(courses_url)

    subject = f"Welcome to {app_name} — Registration Confirmed"
    body_html = f"""
      <p style="margin: 0 0 14px;">Hi <strong>{safe_name}</strong>,</p>
      <p style="margin: 0 0 16px;">
        Welcome to <strong>{escape_html(app_name)}</strong>! Your student account has been created successfully and is ready for learning.
      </p>
      <table role="presentation" width="100%" cellspacing="0" cellpadding="0" border="0"
             style="background-color: #f8fafc; border: 1px solid #e2e8f0; border-radius: 12px; margin: 18px 0;">
        <tr>
          <td style="padding: 16px 20px; font-size: 14px; color: #334155;">
            <div style="margin-bottom: 6px;"><strong>Account Email:</strong> {safe_email}</div>
            <div><strong>Account Role:</strong> Student</div>
          </td>
        </tr>
      </table>
      <p style="margin: 0 0 12px;">
        You can now explore structured courses, track your lesson progress, use AI-guided tutoring, and earn verifiable certificates.
        Start browsing our catalog at <a href="{safe_courses_url}" style="color: #2563eb; text-decoration: none; font-weight: 600;">Explore Courses</a>.
      </p>
    """
    html_body = _render_base_template(
        preheader=f"Your {app_name} account is ready.",
        title="Welcome to Smarttopia!",
        subtitle="Your student registration is confirmed.",
        body_html=body_html,
        cta_label="Log In to Your Account",
        cta_url=login_url,
        footer_note="If you did not create this account, please contact our support team immediately.",
        app_name=app_name,
        support_email=support_email,
    )
    text_body = (
        f"Hi {user_name},\n\n"
        f"Welcome to {app_name}! Your student account ({user_email}) has been created successfully.\n\n"
        f"Log in: {login_url}\n"
        f"Explore courses: {courses_url}\n\n"
        f"If you did not create this account, please contact support."
    )
    return subject, html_body, text_body


def build_enquiry_admin_email(
    reference_code: str,
    sender_name: str,
    sender_email: str,
    enquiry_subject: str,
    message: str,
    submitted_at: str,
    client_ip: str | None = None,
    app_name: str = "Smarttopia EduTech",
):
    safe_ref = escape_html(reference_code)
    safe_name = escape_html(sender_name)
    safe_email = escape_html(sender_email)
    safe_subject = escape_html(enquiry_subject)
    safe_message = _nl2br_escaped(message)
    safe_time = escape_html(submitted_at)
    safe_ip = escape_html(client_ip or "N/A")

    subject = f"[{app_name} Enquiry {reference_code}] {enquiry_subject}"
    body_html = f"""
      <p style="margin: 0 0 14px;">A new contact enquiry has been submitted on <strong>{escape_html(app_name)}</strong>.</p>
      <table role="presentation" width="100%" cellspacing="0" cellpadding="0" border="0"
             style="background-color: #f8fafc; border: 1px solid #e2e8f0; border-radius: 12px; margin: 16px 0;">
        <tr>
          <td style="padding: 18px 20px; font-size: 14px; color: #1e293b;">
            <div style="margin-bottom: 8px;"><strong>Reference ID:</strong> {safe_ref}</div>
            <div style="margin-bottom: 8px;"><strong>Sender Name:</strong> {safe_name}</div>
            <div style="margin-bottom: 8px;"><strong>Sender Email:</strong> <a href="mailto:{safe_email}" style="color: #2563eb; text-decoration: none;">{safe_email}</a></div>
            <div style="margin-bottom: 8px;"><strong>Subject:</strong> {safe_subject}</div>
            <div style="margin-bottom: 8px;"><strong>Submitted At (UTC):</strong> {safe_time}</div>
            <div><strong>Client IP:</strong> {safe_ip}</div>
          </td>
        </tr>
      </table>
      <div style="margin-top: 16px;">
        <div style="font-size: 12px; font-weight: 700; text-transform: uppercase; letter-spacing: 0.8px; color: #64748b; margin-bottom: 8px;">
          Message
        </div>
        <div style="background-color: #ffffff; border: 1px solid #cbd5e1; border-left: 4px solid #2563eb; border-radius: 8px; padding: 16px; color: #0f172a; font-size: 14px; line-height: 1.65;">
          {safe_message}
        </div>
      </div>
      <p style="margin: 18px 0 0; font-size: 13px; color: #64748b;">
        Reply directly to this email to respond to <strong>{safe_name}</strong> ({safe_email}).
      </p>
    """
    html_body = _render_base_template(
        preheader=f"New enquiry from {sender_name}: {enquiry_subject}",
        title="New Contact Enquiry Received",
        subtitle=f"Reference: {reference_code}",
        body_html=body_html,
        footer_note="Automated administrator notification from Smarttopia Contact & Enquiry service.",
        app_name=app_name,
    )
    text_body = (
        f"New Contact Enquiry ({reference_code})\n"
        f"From: {sender_name} <{sender_email}>\n"
        f"Subject: {enquiry_subject}\n"
        f"Submitted At (UTC): {submitted_at}\n"
        f"Client IP: {client_ip or 'N/A'}\n\n"
        f"Message:\n{message}\n"
    )
    return subject, html_body, text_body


def build_enquiry_user_ack_email(
    reference_code: str,
    sender_name: str,
    enquiry_subject: str,
    message: str,
    home_url: str,
    support_email: str | None = None,
    app_name: str = "Smarttopia EduTech",
):
    safe_ref = escape_html(reference_code)
    safe_name = escape_html(sender_name)
    safe_subject = escape_html(enquiry_subject)
    safe_message = _nl2br_escaped(message)

    subject = f"We received your enquiry [{reference_code}] — {app_name}"
    body_html = f"""
      <p style="margin: 0 0 14px;">Hi <strong>{safe_name}</strong>,</p>
      <p style="margin: 0 0 16px;">
        Thank you for contacting <strong>{escape_html(app_name)}</strong>. We have received your message and our team will review and respond to you shortly.
      </p>
      <table role="presentation" width="100%" cellspacing="0" cellpadding="0" border="0"
             style="background-color: #eff6ff; border: 1px solid #bfdbfe; border-radius: 12px; margin: 18px 0;">
        <tr>
          <td style="padding: 16px 20px; font-size: 14px; color: #1e3a8a;">
            <div style="margin-bottom: 6px;"><strong>Reference Number:</strong> {safe_ref}</div>
            <div><strong>Topic:</strong> {safe_subject}</div>
          </td>
        </tr>
      </table>
      <div style="margin-top: 14px;">
        <div style="font-size: 12px; font-weight: 700; text-transform: uppercase; letter-spacing: 0.8px; color: #64748b; margin-bottom: 8px;">
          Copy of your message
        </div>
        <div style="background-color: #f8fafc; border: 1px solid #e2e8f0; border-radius: 8px; padding: 14px 16px; color: #475569; font-size: 13.5px; line-height: 1.6;">
          {safe_message}
        </div>
      </div>
    """
    html_body = _render_base_template(
        preheader=f"Thanks for contacting {app_name}. Reference: {reference_code}",
        title="Enquiry Received",
        subtitle="Thank you for reaching out to Smarttopia.",
        body_html=body_html,
        cta_label="Visit Smarttopia",
        cta_url=home_url,
        footer_note="Please keep your reference number handy for any follow-up.",
        app_name=app_name,
        support_email=support_email,
    )
    text_body = (
        f"Hi {sender_name},\n\n"
        f"Thank you for contacting {app_name}. We have received your enquiry and will respond shortly.\n\n"
        f"Reference Number: {reference_code}\n"
        f"Topic: {enquiry_subject}\n\n"
        f"Your message:\n{message}\n"
    )
    return subject, html_body, text_body


def build_enrollment_confirmation_email(
    user_name: str,
    course_title: str,
    course_url: str,
    amount: float = 0.0,
    currency: str = "INR",
    payment_id: str | None = None,
    order_id: str | None = None,
    support_email: str | None = None,
    app_name: str = "Smarttopia EduTech",
):
    safe_name = escape_html(user_name)
    safe_course = escape_html(course_title)

    payment_rows = ""
    payment_text = ""
    if amount and amount > 0:
        formatted_amount = f"{escape_html(currency)} {amount:,.2f}"
        payment_rows = f"""
          <div style="margin-top: 6px;"><strong>Amount Paid:</strong> {formatted_amount}</div>
          {f'<div style="margin-top: 6px;"><strong>Payment ID:</strong> {escape_html(payment_id)}</div>' if payment_id else ''}
          {f'<div style="margin-top: 6px;"><strong>Order ID:</strong> {escape_html(order_id)}</div>' if order_id else ''}
        """
        payment_text = f"\nAmount Paid: {currency} {amount:,.2f}"
        if payment_id:
            payment_text += f"\nPayment ID: {payment_id}"
        if order_id:
            payment_text += f"\nOrder ID: {order_id}"

    subject = f"Enrollment Confirmed: {course_title} — {app_name}"
    body_html = f"""
      <p style="margin: 0 0 14px;">Hi <strong>{safe_name}</strong>,</p>
      <p style="margin: 0 0 16px;">
        Congratulations! You are officially enrolled in <strong>{safe_course}</strong>.
      </p>
      <table role="presentation" width="100%" cellspacing="0" cellpadding="0" border="0"
             style="background-color: #f8fafc; border: 1px solid #e2e8f0; border-radius: 12px; margin: 18px 0;">
        <tr>
          <td style="padding: 16px 20px; font-size: 14px; color: #334155;">
            <div><strong>Course:</strong> {safe_course}</div>
            {payment_rows}
          </td>
        </tr>
      </table>
      <p style="margin: 0;">You can begin watching lessons and tracking your progress right away.</p>
    """
    html_body = _render_base_template(
        preheader=f"You are enrolled in {course_title}.",
        title="Course Enrollment Confirmed",
        subtitle="Start learning at your own pace.",
        body_html=body_html,
        cta_label="Start Learning Now",
        cta_url=course_url,
        app_name=app_name,
        support_email=support_email,
    )
    text_body = (
        f"Hi {user_name},\n\n"
        f"You are enrolled in {course_title}.{payment_text}\n\n"
        f"Open course: {course_url}\n"
    )
    return subject, html_body, text_body


def build_certificate_issued_email(
    user_name: str,
    course_title: str,
    certificate_number: str,
    verify_url: str,
    support_email: str | None = None,
    app_name: str = "Smarttopia EduTech",
):
    safe_name = escape_html(user_name)
    safe_course = escape_html(course_title)
    safe_cert = escape_html(certificate_number)

    subject = f"Certificate Issued for {course_title} — {app_name}"
    body_html = f"""
      <p style="margin: 0 0 14px;">Hi <strong>{safe_name}</strong>,</p>
      <p style="margin: 0 0 16px;">
        Congratulations on completing <strong>{safe_course}</strong>! Your verifiable certificate has been generated.
      </p>
      <table role="presentation" width="100%" cellspacing="0" cellpadding="0" border="0"
             style="background-color: #eff6ff; border: 1px solid #bfdbfe; border-radius: 12px; margin: 18px 0;">
        <tr>
          <td style="padding: 16px 20px; font-size: 14px; color: #1e3a8a;">
            <div style="margin-bottom: 6px;"><strong>Course:</strong> {safe_course}</div>
            <div><strong>Certificate ID:</strong> {safe_cert}</div>
          </td>
        </tr>
      </table>
      <p style="margin: 0;">Anyone can verify this credential online using your unique Certificate ID.</p>
    """
    html_body = _render_base_template(
        preheader=f"Your certificate {certificate_number} is ready.",
        title="Certificate Issued!",
        subtitle="Share and verify your achievement.",
        body_html=body_html,
        cta_label="Verify Certificate",
        cta_url=verify_url,
        app_name=app_name,
        support_email=support_email,
    )
    text_body = (
        f"Hi {user_name},\n\n"
        f"Congratulations on completing {course_title}!\n"
        f"Certificate ID: {certificate_number}\n"
        f"Verify online: {verify_url}\n"
    )
    return subject, html_body, text_body


def build_account_created_email(
    user_name: str,
    role_label: str,
    login_url: str,
    login_email: str | None = None,
    login_password: str | None = None,
    support_email: str | None = None,
    app_name: str = "Smarttopia EduTech",
):
    safe_name = escape_html(user_name)
    safe_role = escape_html(role_label)

    subject = f"Your {role_label} Account is Ready — {app_name}"
    credentials_html = ""
    credentials_text = ""
    if login_email and login_password:
        safe_email = escape_html(login_email)
        safe_password = escape_html(login_password)
        credentials_html = f"""
      <div style="margin: 16px 0; padding: 14px; background: #f8fafc; border: 1px solid #e2e8f0; border-radius: 8px;">
        <p style="margin: 0 0 8px;"><strong>Login email:</strong> {safe_email}</p>
        <p style="margin: 0;"><strong>Temporary password:</strong> <code>{safe_password}</code></p>
      </div>
        """
        credentials_text = (
            f"Login email: {login_email}\n"
            f"Temporary password: {login_password}\n"
        )

    body_html = f"""
      <p style="margin: 0 0 14px;">Hi <strong>{safe_name}</strong>,</p>
      <p style="margin: 0 0 16px;">
        An administrator has created your <strong>{safe_role}</strong> account on <strong>{escape_html(app_name)}</strong>.
      </p>
      {credentials_html}
      <p style="margin: 0;">
        Please log in with the credentials above and change your password promptly for security.
      </p>
    """
    html_body = _render_base_template(
        preheader=f"Your {role_label} account on {app_name} is active.",
        title=f"{role_label} Account Created",
        subtitle="Sign in to access your dashboard.",
        body_html=body_html,
        cta_label="Sign In",
        cta_url=login_url,
        app_name=app_name,
        support_email=support_email,
    )
    text_body = (
        f"Hi {user_name},\n\n"
        f"Your {role_label} account on {app_name} has been created.\n"
        f"{credentials_text}"
        f"Sign in at: {login_url}\n"
    )
    return subject, html_body, text_body
