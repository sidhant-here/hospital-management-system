from fastapi import APIRouter, Depends
from sqlalchemy.orm import Session, joinedload
from sqlalchemy import func
from pydantic import BaseModel
from typing import List, Optional
from datetime import date, datetime, timedelta
from database import get_db
import models

router = APIRouter(prefix="/api/ai", tags=["AI Chat"])


class ChatMessage(BaseModel):
    message: str


class DataCard(BaseModel):
    title: str
    items: List[str]


class ChatResponse(BaseModel):
    response: str
    cards: List[DataCard]


def search_patients(db: Session, query: str):
    """Search patients by name or MRN."""
    patients = (
        db.query(models.Patient)
        .options(joinedload(models.Patient.user))
        .all()
    )
    results = []
    for p in patients:
        if p.user:
            full_name = f"{p.user.first_name} {p.user.last_name}".lower()
            if query.lower() in full_name or query.lower() in p.mrn.lower():
                results.append(p)
    return results


@router.post("/chat", response_model=ChatResponse)
def chat_with_ai(msg: ChatMessage, db: Session = Depends(get_db)):
    text = msg.message.lower().strip()
    cards: List[DataCard] = []

    # --- Appointment queries ---
    if any(kw in text for kw in ["appointment", "schedule", "today's schedule", "today"]):
        today = date.today()
        start = datetime(today.year, today.month, today.day)
        end = start + timedelta(days=1)
        apts = (
            db.query(models.Appointment)
            .filter(
                models.Appointment.appointment_date >= start,
                models.Appointment.appointment_date < end,
            )
            .order_by(models.Appointment.appointment_date.asc())
            .all()
        )
        if apts:
            items = []
            for apt in apts:
                patient = (
                    db.query(models.Patient)
                    .options(joinedload(models.Patient.user))
                    .filter(models.Patient.id == apt.patient_id)
                    .first()
                )
                p_name = f"{patient.user.first_name} {patient.user.last_name}" if patient and patient.user else "Unknown"
                time_str = apt.appointment_date.strftime("%I:%M %p") if apt.appointment_date else ""
                items.append(f"{time_str} — {p_name} ({apt.status}) — {apt.reason_for_visit or 'General'}")
            cards.append(DataCard(title="Today's Appointments", items=items))
            response = f"You have {len(apts)} appointment(s) scheduled for today. Here's your schedule:"
        else:
            response = "You have no appointments scheduled for today. Your calendar is clear! You can schedule new appointments from the Appointments page."

    # --- Patient queries ---
    elif any(kw in text for kw in ["patient", "critical", "all patients"]):
        if "critical" in text:
            active_rx = (
                db.query(models.Prescription)
                .filter(models.Prescription.status == "ACTIVE")
                .all()
            )
            patient_ids = list(set(rx.patient_id for rx in active_rx))
            patients = (
                db.query(models.Patient)
                .options(joinedload(models.Patient.user))
                .filter(models.Patient.id.in_(patient_ids))
                .all()
            )
            items = []
            for p in patients:
                if p.user:
                    rx_count = sum(1 for rx in active_rx if rx.patient_id == p.id)
                    items.append(f"{p.user.first_name} {p.user.last_name} (MRN: {p.mrn}) — {rx_count} active prescription(s)")
            cards.append(DataCard(title="Patients on Active Medications", items=items))
            response = f"There are {len(patients)} patient(s) currently on active medications that require monitoring:"
        else:
            total = db.query(func.count(models.Patient.id)).scalar() or 0
            response = f"The system currently has {total} registered patients. You can view and manage them on the Patients page. Would you like to know about any specific patient?"

    # --- Medication / pharmacy queries ---
    elif any(kw in text for kw in ["medication", "medicine", "stock", "pharmacy", "low stock", "inventory"]):
        stocks = db.query(models.PharmacyStock).all()
        low_items = []
        reorder_levels = {
            "Antidiabetic": 500, "Antihypertensive": 200, "Antibiotic": 100,
            "Statin": 300, "Analgesic": 500, "Antacid": 200, "Antihistamine": 300,
        }
        for stock in stocks:
            med = db.query(models.Medication).filter(models.Medication.id == stock.medication_id).first()
            if med:
                threshold = reorder_levels.get(med.category, 200)
                if int(stock.quantity) <= threshold:
                    low_items.append(f"{med.name} — {int(stock.quantity)} units (threshold: {threshold})")

        if low_items:
            cards.append(DataCard(title="Low Stock Medications", items=low_items))
            response = f"⚠️ There are {len(low_items)} medication(s) with critically low stock levels. I recommend placing reorders immediately:"
        else:
            response = "All medication stocks are at optimal levels. No reorders needed at this time."

    # --- Prescription queries ---
    elif any(kw in text for kw in ["prescription", "prescribe", "rx"]):
        active = (
            db.query(models.Prescription)
            .filter(models.Prescription.status == "ACTIVE")
            .all()
        )
        items = []
        for rx in active[:10]:
            med = db.query(models.Medication).filter(models.Medication.id == rx.medication_id).first()
            patient = (
                db.query(models.Patient)
                .options(joinedload(models.Patient.user))
                .filter(models.Patient.id == rx.patient_id)
                .first()
            )
            p_name = f"{patient.user.first_name} {patient.user.last_name}" if patient and patient.user else "Unknown"
            med_name = med.name if med else "Unknown"
            items.append(f"{p_name} — {med_name} ({rx.dosage_instructions})")
        if items:
            cards.append(DataCard(title="Active Prescriptions", items=items))
        response = f"There are {len(active)} active prescription(s) in the system."

    # --- Help / greeting ---
    elif any(kw in text for kw in ["hello", "hi", "help", "what can you do", "hey"]):
        response = (
            "Hello, Doctor! 👋 I'm your AI Medical Assistant. Here are some things you can ask me:\n\n"
            "• \"Show today's appointments\" — View your schedule\n"
            "• \"Show critical patients\" — Patients on active medications\n"
            "• \"Check low stock medications\" — Pharmacy inventory alerts\n"
            "• \"Show active prescriptions\" — Current prescription list\n"
            "• \"Give me a summary\" — Quick overview of the hospital status"
        )

    # --- Summary / overview ---
    elif any(kw in text for kw in ["summary", "overview", "status", "dashboard"]):
        today = date.today()
        start = datetime(today.year, today.month, today.day)
        end = start + timedelta(days=1)

        apt_count = (
            db.query(func.count(models.Appointment.id))
            .filter(models.Appointment.appointment_date >= start, models.Appointment.appointment_date < end)
            .scalar() or 0
        )
        patient_count = db.query(func.count(models.Patient.id)).scalar() or 0
        active_rx = (
            db.query(func.count(models.Prescription.id))
            .filter(models.Prescription.status == "ACTIVE")
            .scalar() or 0
        )
        total_meds = db.query(func.count(models.Medication.id)).scalar() or 0

        items = [
            f"📅 Today's Appointments: {apt_count}",
            f"👥 Total Patients: {patient_count}",
            f"💊 Active Prescriptions: {active_rx}",
            f"🏥 Medications in System: {total_meds}",
        ]
        cards.append(DataCard(title="Hospital Status Summary", items=items))
        response = "Here's your quick hospital overview for today:"

    # --- Fallback ---
    else:
        response = (
            "I'm not sure I understand that query. Here are some things you can ask me:\n\n"
            "• \"Show today's appointments\"\n"
            "• \"Show critical patients\"\n"
            "• \"Check low stock medications\"\n"
            "• \"Show active prescriptions\"\n"
            "• \"Give me a summary\""
        )

    return ChatResponse(response=response, cards=cards)
