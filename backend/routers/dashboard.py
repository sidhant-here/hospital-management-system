from fastapi import APIRouter, Depends
from sqlalchemy.orm import Session, joinedload
from sqlalchemy import func
from pydantic import BaseModel
from typing import List
from datetime import date, datetime, timedelta
from database import get_db
import models

router = APIRouter(prefix="/api/dashboard", tags=["Dashboard"])


class QueueItem(BaseModel):
    id: str
    patient_name: str
    time: str
    reason: str
    status: str


class AIAlert(BaseModel):
    title: str
    description: str
    urgency: str  # HIGH, MEDIUM, LOW
    patient_name: str


class DashboardResponse(BaseModel):
    todays_appointments: int
    pending_reports: int
    ai_alerts_count: int
    critical_patients: int
    patient_queue: List[QueueItem]
    ai_alerts: List[AIAlert]


@router.get("/stats", response_model=DashboardResponse)
def get_dashboard_stats(db: Session = Depends(get_db)):
    today = date.today()
    start = datetime(today.year, today.month, today.day, 0, 0, 0)
    end = start + timedelta(days=1)

    # Count today's appointments
    todays_count = (
        db.query(func.count(models.Appointment.id))
        .filter(
            models.Appointment.appointment_date >= start,
            models.Appointment.appointment_date < end,
        )
        .scalar()
        or 0
    )

    # Count pending (scheduled but not completed) appointments
    pending = (
        db.query(func.count(models.Appointment.id))
        .filter(
            models.Appointment.status.in_(["SCHEDULED", "WAITING"]),
            models.Appointment.appointment_date < end,
        )
        .scalar()
        or 0
    )

    # Count active prescriptions (proxy for critical patients)
    active_rx = (
        db.query(func.count(func.distinct(models.Prescription.patient_id)))
        .filter(models.Prescription.status == "ACTIVE")
        .scalar()
        or 0
    )

    # Build today's patient queue
    todays_appointments = (
        db.query(models.Appointment)
        .filter(
            models.Appointment.appointment_date >= start,
            models.Appointment.appointment_date < end,
        )
        .order_by(models.Appointment.appointment_date.asc())
        .all()
    )

    queue = []
    for apt in todays_appointments:
        patient = (
            db.query(models.Patient)
            .options(joinedload(models.Patient.user))
            .filter(models.Patient.id == apt.patient_id)
            .first()
        )
        p_user = patient.user if patient else None
        queue.append(
            QueueItem(
                id=apt.id,
                patient_name=f"{p_user.first_name} {p_user.last_name}" if p_user else "Unknown",
                time=apt.appointment_date.strftime("%I:%M %p") if apt.appointment_date else "",
                reason=apt.reason_for_visit or "General",
                status=apt.status,
            )
        )

    # Build AI alerts from low-stock pharmacy + active prescriptions
    ai_alerts = []

    # Check low stock medications
    stocks = db.query(models.PharmacyStock).all()
    reorder_levels = {
        "Antidiabetic": 500,
        "Antihypertensive": 200,
        "Antibiotic": 100,
        "Statin": 300,
        "Analgesic": 500,
        "Antacid": 200,
        "Antihistamine": 300,
        "Antidiabetic": 100,
    }
    for stock in stocks:
        med = db.query(models.Medication).filter(models.Medication.id == stock.medication_id).first()
        if med:
            threshold = reorder_levels.get(med.category, 200)
            if float(stock.quantity) <= threshold:
                ai_alerts.append(
                    AIAlert(
                        title=f"Low Stock: {med.name}",
                        description=f"Only {int(stock.quantity)} units remaining. Reorder threshold is {threshold}.",
                        urgency="HIGH",
                        patient_name="Pharmacy",
                    )
                )

    # Check expiring medications (within 90 days)
    soon = today + timedelta(days=90)
    expiring = (
        db.query(models.PharmacyStock)
        .filter(models.PharmacyStock.expiry_date <= soon)
        .all()
    )
    for stock in expiring:
        med = db.query(models.Medication).filter(models.Medication.id == stock.medication_id).first()
        if med:
            days_left = (stock.expiry_date - today).days
            ai_alerts.append(
                AIAlert(
                    title=f"Expiring: {med.name}",
                    description=f"Batch {stock.batch_number} expires in {days_left} days ({stock.expiry_date.isoformat()}).",
                    urgency="HIGH" if days_left < 30 else "MEDIUM",
                    patient_name="Pharmacy",
                )
            )

    return DashboardResponse(
        todays_appointments=todays_count,
        pending_reports=pending,
        ai_alerts_count=len(ai_alerts),
        critical_patients=active_rx,
        patient_queue=queue,
        ai_alerts=ai_alerts,
    )


class NavCountsResponse(BaseModel):
    appointments_today: int
    low_stock: int
    total_patients: int


@router.get("/nav-counts", response_model=NavCountsResponse)
def get_nav_counts(db: Session = Depends(get_db)):
    """Return counts used for sidebar navigation badges."""
    today = date.today()
    start = datetime(today.year, today.month, today.day, 0, 0, 0)
    end = start + timedelta(days=1)

    apt_count = (
        db.query(func.count(models.Appointment.id))
        .filter(
            models.Appointment.appointment_date >= start,
            models.Appointment.appointment_date < end,
        )
        .scalar()
        or 0
    )

    patient_count = db.query(func.count(models.Patient.id)).scalar() or 0

    # Count low-stock medications
    reorder_levels = {
        "Antidiabetic": 500, "Antihypertensive": 200, "Antibiotic": 100,
        "Statin": 300, "Analgesic": 500, "Antacid": 200, "Antihistamine": 300,
    }
    stocks = db.query(models.PharmacyStock).all()
    low_stock = 0
    for stock in stocks:
        med = db.query(models.Medication).filter(models.Medication.id == stock.medication_id).first()
        if med:
            threshold = reorder_levels.get(med.category, 200)
            if int(stock.quantity) <= threshold:
                low_stock += 1

    return NavCountsResponse(
        appointments_today=apt_count,
        low_stock=low_stock,
        total_patients=patient_count,
    )

