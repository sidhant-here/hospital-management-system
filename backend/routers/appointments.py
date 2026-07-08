from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session, joinedload
from pydantic import BaseModel
from typing import List, Optional
from datetime import date, datetime, timedelta
from database import get_db
import models
import uuid

router = APIRouter(prefix="/api/appointments", tags=["Appointments"])


# --- Pydantic Schemas ---
class AppointmentCreate(BaseModel):
    patient_id: str
    doctor_id: str
    appointment_date: str  # ISO format: "2026-07-08T09:00:00"
    reason_for_visit: Optional[str] = None


class AppointmentUpdate(BaseModel):
    status: Optional[str] = None  # SCHEDULED, WAITING, IN_PROGRESS, COMPLETED, CANCELLED
    reason_for_visit: Optional[str] = None


class AppointmentResponse(BaseModel):
    id: str
    patient_id: str
    patient_name: str
    patient_mrn: str
    doctor_id: str
    doctor_name: str
    doctor_specialization: str
    appointment_date: str
    time_display: str
    status: str
    reason_for_visit: Optional[str] = None


def _appointment_to_response(apt: models.Appointment, db: Session) -> dict:
    # Get patient info
    patient = db.query(models.Patient).options(
        joinedload(models.Patient.user)
    ).filter(models.Patient.id == apt.patient_id).first()
    
    # Get doctor info
    doctor = db.query(models.Doctor).options(
        joinedload(models.Doctor.user)
    ).filter(models.Doctor.id == apt.doctor_id).first()

    patient_user = patient.user if patient else None
    doctor_user = doctor.user if doctor else None

    return {
        "id": apt.id,
        "patient_id": apt.patient_id,
        "patient_name": f"{patient_user.first_name} {patient_user.last_name}" if patient_user else "Unknown",
        "patient_mrn": patient.mrn if patient else "N/A",
        "doctor_id": apt.doctor_id,
        "doctor_name": f"Dr. {doctor_user.last_name}" if doctor_user else "Unknown",
        "doctor_specialization": doctor.specialization if doctor else "N/A",
        "appointment_date": apt.appointment_date.isoformat() if apt.appointment_date else "",
        "time_display": apt.appointment_date.strftime("%I:%M %p") if apt.appointment_date else "",
        "status": apt.status,
        "reason_for_visit": apt.reason_for_visit,
    }


@router.get("", response_model=List[AppointmentResponse])
def get_appointments(
    date_filter: Optional[str] = None,  # "today", "upcoming", or ISO date
    doctor_id: Optional[str] = None,
    status: Optional[str] = None,
    db: Session = Depends(get_db),
):
    query = db.query(models.Appointment)

    if date_filter:
        today = date.today()
        if date_filter == "today":
            start = datetime(today.year, today.month, today.day, 0, 0, 0)
            end = start + timedelta(days=1)
            query = query.filter(
                models.Appointment.appointment_date >= start,
                models.Appointment.appointment_date < end,
            )
        elif date_filter == "upcoming":
            now = datetime.now()
            query = query.filter(models.Appointment.appointment_date >= now)
        else:
            try:
                filter_date = date.fromisoformat(date_filter)
                start = datetime(filter_date.year, filter_date.month, filter_date.day, 0, 0, 0)
                end = start + timedelta(days=1)
                query = query.filter(
                    models.Appointment.appointment_date >= start,
                    models.Appointment.appointment_date < end,
                )
            except ValueError:
                pass

    if doctor_id:
        query = query.filter(models.Appointment.doctor_id == doctor_id)

    if status and status != "All":
        query = query.filter(models.Appointment.status == status)

    appointments = query.order_by(models.Appointment.appointment_date.asc()).all()
    return [_appointment_to_response(apt, db) for apt in appointments]


@router.post("", response_model=AppointmentResponse, status_code=201)
def create_appointment(data: AppointmentCreate, db: Session = Depends(get_db)):
    # Validate patient exists
    patient = db.query(models.Patient).filter(models.Patient.id == data.patient_id).first()
    if not patient:
        raise HTTPException(status_code=404, detail="Patient not found")

    # Validate doctor exists
    doctor = db.query(models.Doctor).filter(models.Doctor.id == data.doctor_id).first()
    if not doctor:
        raise HTTPException(status_code=404, detail="Doctor not found")

    apt = models.Appointment(
        id=str(uuid.uuid4()),
        patient_id=data.patient_id,
        doctor_id=data.doctor_id,
        appointment_date=datetime.fromisoformat(data.appointment_date),
        status="SCHEDULED",
        reason_for_visit=data.reason_for_visit,
    )
    db.add(apt)
    db.commit()
    db.refresh(apt)
    return _appointment_to_response(apt, db)


@router.put("/{appointment_id}", response_model=AppointmentResponse)
def update_appointment(
    appointment_id: str, data: AppointmentUpdate, db: Session = Depends(get_db)
):
    apt = db.query(models.Appointment).filter(models.Appointment.id == appointment_id).first()
    if not apt:
        raise HTTPException(status_code=404, detail="Appointment not found")

    if data.status is not None:
        apt.status = data.status
    if data.reason_for_visit is not None:
        apt.reason_for_visit = data.reason_for_visit

    db.commit()
    db.refresh(apt)
    return _appointment_to_response(apt, db)


@router.delete("/{appointment_id}", status_code=204)
def cancel_appointment(appointment_id: str, db: Session = Depends(get_db)):
    apt = db.query(models.Appointment).filter(models.Appointment.id == appointment_id).first()
    if not apt:
        raise HTTPException(status_code=404, detail="Appointment not found")
    apt.status = "CANCELLED"
    db.commit()
    return None


@router.get("/doctors", response_model=list)
def get_doctors(db: Session = Depends(get_db)):
    """Return list of doctors for dropdown selectors."""
    doctors = db.query(models.Doctor).options(joinedload(models.Doctor.user)).all()
    return [
        {
            "id": doc.id,
            "name": f"Dr. {doc.user.first_name} {doc.user.last_name}" if doc.user else "Unknown",
            "specialization": doc.specialization,
            "department": doc.department,
        }
        for doc in doctors
    ]
