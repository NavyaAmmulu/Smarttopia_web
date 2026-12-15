from datetime import datetime
import logging

from extensions import db
from models.notification import Notification
from models.university import University
from models.user import User
from services.email_service import send_email

logger = logging.getLogger(__name__)


def get_active_super_admin_recipients():
    return User.query.filter_by(role="super_admin", is_active=True).all()


def get_university_notification_recipient(university_id):
    if not university_id:
        return None, None
    uni = University.query.get(university_id)
    if not uni or not uni.is_active:
        return None, None
    uni_user = User.query.get(uni.user_id)
    if not uni_user or not uni_user.is_active:
        logger.warning("Owning university user inactive or missing for university_id=%s", university_id)
        return uni, None
    return uni, uni_user


def create_in_app_notification(
    recipient_user_id: int,
    actor_user_id: int | None,
    event_type: str,
    title: str,
    message: str,
    related_entity_type: str | None = None,
    related_entity_id: int | None = None,
    action_url: str | None = None,
    idempotency_key: str | None = None,
):
    if idempotency_key:
        existing = Notification.query.filter_by(idempotency_key=idempotency_key).first()
        if existing:
            return existing, False

    notif = Notification(
        recipient_user_id=recipient_user_id,
        actor_user_id=actor_user_id,
        event_type=event_type,
        title=title[:200],
        message=message,
        related_entity_type=related_entity_type,
        related_entity_id=related_entity_id,
        action_url=action_url,
        idempotency_key=idempotency_key,
        is_read=False,
        email_status="pending",
    )
    db.session.add(notif)
    db.session.commit()
    return notif, True


def send_notification_email(notif: Notification, recipient_email: str, subject: str, html_body: str, text_body: str):
    if notif.email_status == "sent":
        return True
    try:
        res = send_email(
            to_email=recipient_email,
            subject=subject,
            html_body=html_body,
            text_body=text_body,
            fail_silently=True,
        )
        if res and res.get("success"):
            notif.email_status = "sent"
            notif.email_sent_at = datetime.utcnow()
            notif.email_error = None
        else:
            notif.email_status = "failed"
            notif.email_error = (res or {}).get("error") or "SMTP delivery failed"
    except Exception as exc:
        notif.email_status = "failed"
        notif.email_error = str(exc)[:500]
    db.session.commit()
    return notif.email_status == "sent"


def notify_successful_course_enrollment(enrollment, course, student, payment=None):
    uni, uni_user = get_university_notification_recipient(course.university_id)
    super_admins = get_active_super_admin_recipients()

    uni_name = uni.name if uni else "Smarttopia Platform"
    enrollment_type = "Paid" if payment else "Free"
    paid_info = f"{payment.currency} {payment.amount}" if payment else "Free"
    title = "New Student Course Enrollment"
    message = f"A new student ({student.name}) has enrolled in {course.title}."
    subject = f"New Student Enrollment – {course.title} | Smarttopia"

    html_body = (
        f"<h2>{title}</h2>"
        f"<p><strong>Student:</strong> {student.name} (ID: {student.id})</p>"
        f"<p><strong>Course:</strong> {course.title} (ID: {course.id})</p>"
        f"<p><strong>University:</strong> {uni_name}</p>"
        f"<p><strong>Enrollment ID:</strong> {enrollment.id} | <strong>Type:</strong> {enrollment_type} ({paid_info})</p>"
    )
    text_body = f"{title}\nStudent: {student.name}\nCourse: {course.title}\nUniversity: {uni_name}\nType: {enrollment_type} ({paid_info})"

    recipients = []
    for sa in super_admins:
        recipients.append((sa, "/admin-enrollments"))
    if uni_user:
        recipients.append((uni_user, "/university-dashboard"))

    for recipient, action_url in recipients:
        idem = f"course_enr_{enrollment.id}_user_{recipient.id}"
        notif, created = create_in_app_notification(
            recipient_user_id=recipient.id,
            actor_user_id=student.id,
            event_type="course_enrollment",
            title=title,
            message=message,
            related_entity_type="enrollment",
            related_entity_id=enrollment.id,
            action_url=action_url,
            idempotency_key=idem,
        )
        if created or notif.email_status == "pending":
            send_notification_email(notif, recipient.email, subject, html_body, text_body)


def notify_successful_degree_enrollment(degree_enrollment, program, student, application, payment=None):
    uni, uni_user = get_university_notification_recipient(program.university_id)
    super_admins = get_active_super_admin_recipients()

    uni_name = uni.name if uni else "Smarttopia Partner University"
    title = "New Student Master's Degree Enrollment"
    message = f"A new student ({student.name}) has successfully enrolled in {program.program_name}."
    subject = f"New Master's Student Enrollment – {program.program_name} | Smarttopia"
    deposit_status = payment.status if payment else "confirmed"

    html_body = (
        f"<h2>{title}</h2>"
        f"<p><strong>Student:</strong> {student.name} (ID: {student.id})</p>"
        f"<p><strong>Program:</strong> {program.program_name} ({program.degree_type})</p>"
        f"<p><strong>University:</strong> {uni_name}</p>"
        f"<p><strong>Application ID:</strong> {application.application_number} | <strong>Degree Enrollment ID:</strong> {degree_enrollment.id}</p>"
        f"<p><strong>Study Mode:</strong> {program.study_mode} | <strong>Deposit Status:</strong> {deposit_status}</p>"
    )
    text_body = f"{title}\nStudent: {student.name}\nProgram: {program.program_name}\nUniversity: {uni_name}\nApplication: {application.application_number}"

    recipients = []
    for sa in super_admins:
        recipients.append((sa, "/super-admin-dashboard"))
    if uni_user:
        recipients.append((uni_user, "/university-dashboard"))

    for recipient, action_url in recipients:
        idem = f"degree_enr_{degree_enrollment.id}_user_{recipient.id}"
        notif, created = create_in_app_notification(
            recipient_user_id=recipient.id,
            actor_user_id=student.id,
            event_type="degree_enrollment",
            title=title,
            message=message,
            related_entity_type="degree_enrollment",
            related_entity_id=degree_enrollment.id,
            action_url=action_url,
            idempotency_key=idem,
        )
        if created or notif.email_status == "pending":
            send_notification_email(notif, recipient.email, subject, html_body, text_body)


def retry_failed_notification_emails():
    failed = Notification.query.filter_by(email_status="failed").all()
    retried = 0
    for notif in failed:
        recipient = User.query.get(notif.recipient_user_id)
        if not recipient or not recipient.is_active:
            continue
        if send_notification_email(notif, recipient.email, notif.title, f"<p>{notif.message}</p>", notif.message):
            retried += 1
    return retried
