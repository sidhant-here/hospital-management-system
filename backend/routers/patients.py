from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session, joinedload
from pydantic import BaseModel
from typing import List, Optional
from datetime import date
from database import get_db
import models
import uuid

router = APIRouter(prefix="/api/patients", tags=["Patients"])


# --- Pydantic Schemas ---
class PatientCreate(BaseModel):
    first_name: str
    last_name: str
    email: Optional[str] = None
    phone: Optional[str] = None
    mrn: str
    date_of_birth: date
    gender: Optional[str] = None
    blood_group: Optional[str] = None
    address: Optional[str] = None
    emergency_contact_name: Optional[str] = None
    emergency_contact_phone: Optional[str] = None


class PatientUpdate(BaseModel):
    first_name: Optional[str] = None
    last_name: Optional[str] = None
    phone: Optional[str] = None
    gender: Optional[str] = None
    blood_group: Optional[str] = None
    address: Optional[str] = None
    emergency_contact_name: Optional[str] = None
    emergency_contact_phone: Optional[str] = None


class PatientResponse(BaseModel):
    id: str
    mrn: str
    first_name: str
    last_name: str
    email: Optional[str] = None
    phone: Optional[str] = None
    date_of_birth: date
    gender: Optional[str] = None
    blood_group: Optional[str] = None
    address: Optional[str] = None
    emergency_contact_name: Optional[str] = None
    emergency_contact_phone: Optional[str] = None


class PrescriptionResponse(BaseModel):
    id: str
    medication_name: str
    dosage_instructions: str
    duration_days: Optional[int] = None
    status: str
    date_prescribed: Optional[str] = None


# --- Helper to build response from ORM ---
def _patient_to_response(patient: models.Patient) -> dict:
    user = patient.user
    return {
        "id": patient.id,
        "mrn": patient.mrn,
        "first_name": user.first_name if user else "Unknown",
        "last_name": user.last_name if user else "Unknown",
        "email": user.email if user else None,
        "phone": user.phone if user else None,
        "date_of_birth": patient.date_of_birth,
        "gender": patient.gender,
        "blood_group": patient.blood_group,
        "address": patient.address,
        "emergency_contact_name": patient.emergency_contact_name,
        "emergency_contact_phone": patient.emergency_contact_phone,
    }


# --- Endpoints ---
@router.get("", response_model=List[PatientResponse])
def get_patients(
    search: Optional[str] = None,
    gender: Optional[str] = None,
    skip: int = 0,
    limit: int = 100,
    db: Session = Depends(get_db),
):
    query = db.query(models.Patient).options(joinedload(models.Patient.user))

    if gender and gender not in ("All", "All Genders"):
        query = query.join(models.User).filter(models.Patient.gender == gender)

    if search:
        search_term = f"%{search}%"
        if not gender or gender in ("All", "All Genders"):
            query = query.join(models.User)
        query = query.filter(
            (models.User.first_name.ilike(search_term))
            | (models.User.last_name.ilike(search_term))
            | (models.Patient.mrn.ilike(search_term))
        )

    patients = query.offset(skip).limit(limit).all()
    return [_patient_to_response(p) for p in patients]


@router.get("/{patient_id}", response_model=PatientResponse)
def get_patient(patient_id: str, db: Session = Depends(get_db)):
    patient = (
        db.query(models.Patient)
        .options(joinedload(models.Patient.user))
        .filter(models.Patient.id == patient_id)
        .first()
    )
    if not patient:
        raise HTTPException(status_code=404, detail="Patient not found")
    return _patient_to_response(patient)


@router.post("", response_model=PatientResponse, status_code=201)
def create_patient(data: PatientCreate, db: Session = Depends(get_db)):
    # Check duplicate MRN
    existing = db.query(models.Patient).filter(models.Patient.mrn == data.mrn).first()
    if existing:
        raise HTTPException(status_code=400, detail="MRN already exists")

    user = models.User(
        id=str(uuid.uuid4()),
        email=data.email or f"{data.mrn.lower()}@patient.aihms.com",
        password_hash="placeholder",
        role="PATIENT",
        first_name=data.first_name,
        last_name=data.last_name,
        phone=data.phone,
    )
    db.add(user)
    db.flush()

    patient = models.Patient(
        id=str(uuid.uuid4()),
        user_id=user.id,
        mrn=data.mrn,
        date_of_birth=data.date_of_birth,
        gender=data.gender,
        blood_group=data.blood_group,
        address=data.address,
        emergency_contact_name=data.emergency_contact_name,
        emergency_contact_phone=data.emergency_contact_phone,
    )
    db.add(patient)
    db.commit()
    db.refresh(patient)
    return _patient_to_response(patient)


@router.put("/{patient_id}", response_model=PatientResponse)
def update_patient(patient_id: str, data: PatientUpdate, db: Session = Depends(get_db)):
    patient = (
        db.query(models.Patient)
        .options(joinedload(models.Patient.user))
        .filter(models.Patient.id == patient_id)
        .first()
    )
    if not patient:
        raise HTTPException(status_code=404, detail="Patient not found")

    user = patient.user
    if data.first_name is not None:
        user.first_name = data.first_name
    if data.last_name is not None:
        user.last_name = data.last_name
    if data.phone is not None:
        user.phone = data.phone
    if data.gender is not None:
        patient.gender = data.gender
    if data.blood_group is not None:
        patient.blood_group = data.blood_group
    if data.address is not None:
        patient.address = data.address
    if data.emergency_contact_name is not None:
        patient.emergency_contact_name = data.emergency_contact_name
    if data.emergency_contact_phone is not None:
        patient.emergency_contact_phone = data.emergency_contact_phone

    db.commit()
    db.refresh(patient)
    return _patient_to_response(patient)


@router.delete("/{patient_id}", status_code=204)
def delete_patient(patient_id: str, db: Session = Depends(get_db)):
    patient = db.query(models.Patient).filter(models.Patient.id == patient_id).first()
    if not patient:
        raise HTTPException(status_code=404, detail="Patient not found")

    # Also delete the associated user
    user = db.query(models.User).filter(models.User.id == patient.user_id).first()
    db.delete(patient)
    if user:
        db.delete(user)
    db.commit()
    return None


@router.get("/{patient_id}/prescriptions", response_model=List[PrescriptionResponse])
def get_patient_prescriptions(patient_id: str, db: Session = Depends(get_db)):
    prescriptions = (
        db.query(models.Prescription)
        .filter(models.Prescription.patient_id == patient_id)
        .all()
    )
    results = []
    for rx in prescriptions:
        med = db.query(models.Medication).filter(models.Medication.id == rx.medication_id).first()
        results.append({
            "id": rx.id,
            "medication_name": med.name if med else "Unknown",
            "dosage_instructions": rx.dosage_instructions,
            "duration_days": int(rx.duration_days) if rx.duration_days else None,
            "status": rx.status,
            "date_prescribed": rx.date_prescribed.isoformat() if rx.date_prescribed else None,
        })
    return results
