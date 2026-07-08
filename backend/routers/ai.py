from fastapi import APIRouter, Depends
from sqlalchemy.orm import Session, joinedload
from pydantic import BaseModel
from typing import List, Optional
from database import get_db
import models
import time

router = APIRouter(prefix="/api/ai", tags=["AI Medical Assistant"])


class SummarizeRequest(BaseModel):
    patient_id: str
    record_text: Optional[str] = None


class AIRecommendation(BaseModel):
    title: str
    description: str
    urgency: str  # "HIGH", "MEDIUM", "LOW"


class SummarizeResponse(BaseModel):
    patient_name: str
    major_diseases: List[str]
    current_medications: List[str]
    recent_problems: List[str]
    recommendations: List[AIRecommendation]
    raw_summary: str


# Simulated AI analysis templates based on patient conditions
CONDITION_TEMPLATES = {
    "diabetes": {
        "diseases": ["Type 2 Diabetes"],
        "problems": ["Elevated HbA1c", "Blood sugar fluctuations"],
        "recommendations": [
            AIRecommendation(
                title="Adjust Diabetes Medication",
                description="Consider adjusting current antidiabetic regimen based on recent HbA1c levels.",
                urgency="HIGH",
            ),
            AIRecommendation(
                title="Dietary Consultation",
                description="Refer patient to a nutritionist for a personalized diabetic meal plan.",
                urgency="MEDIUM",
            ),
        ],
    },
    "hypertension": {
        "diseases": ["Hypertension"],
        "problems": ["Elevated blood pressure readings"],
        "recommendations": [
            AIRecommendation(
                title="Blood Pressure Monitoring",
                description="Recommend home blood pressure monitoring and weekly log submission.",
                urgency="MEDIUM",
            ),
        ],
    },
    "cardiac": {
        "diseases": ["Coronary Artery Disease Risk"],
        "problems": ["Elevated cholesterol", "Chest pain episodes"],
        "recommendations": [
            AIRecommendation(
                title="Cardiology Referral",
                description="Recommend stress test and cardiology consultation given risk factors.",
                urgency="HIGH",
            ),
        ],
    },
    "renal": {
        "diseases": ["Chronic Kidney Disease Stage 2"],
        "problems": ["High creatinine", "Low eGFR"],
        "recommendations": [
            AIRecommendation(
                title="Nephrology Referral",
                description="Patient shows early signs of CKD. Immediate nephrology consultation advised.",
                urgency="HIGH",
            ),
            AIRecommendation(
                title="Monitor Kidney Function",
                description="Schedule follow-up creatinine and eGFR tests in 4 weeks.",
                urgency="MEDIUM",
            ),
        ],
    },
    "general": {
        "diseases": [],
        "problems": ["Routine checkup due"],
        "recommendations": [
            AIRecommendation(
                title="Preventive Screening",
                description="Recommend annual blood work, BMI check, and vaccination updates.",
                urgency="LOW",
            ),
        ],
    },
}


@router.post("/summarize", response_model=SummarizeResponse)
def summarize_medical_record(request: SummarizeRequest, db: Session = Depends(get_db)):
    # Simulate processing time
    time.sleep(1)

    # Try to fetch actual patient data from DB
    patient = (
        db.query(models.Patient)
        .options(joinedload(models.Patient.user))
        .filter(models.Patient.id == request.patient_id)
        .first()
    )

    patient_name = "Unknown Patient"
    if patient and patient.user:
        patient_name = f"{patient.user.first_name} {patient.user.last_name}"

    # Get active prescriptions for this patient
    medications = []
    if patient:
        prescriptions = (
            db.query(models.Prescription)
            .filter(
                models.Prescription.patient_id == patient.id,
                models.Prescription.status == "ACTIVE",
            )
            .all()
        )
        for rx in prescriptions:
            med = db.query(models.Medication).filter(models.Medication.id == rx.medication_id).first()
            if med:
                medications.append(f"{med.name} ({rx.dosage_instructions})")

    # Build dynamic AI analysis based on medications and record text
    record_text = (request.record_text or "").lower()
    all_diseases = []
    all_problems = []
    all_recommendations = []

    # Determine conditions from medications and record text
    conditions_detected = set()
    for med_name in medications:
        med_lower = med_name.lower()
        if "metformin" in med_lower or "insulin" in med_lower or "glargine" in med_lower:
            conditions_detected.add("diabetes")
        if "telmisartan" in med_lower or "amlodipine" in med_lower:
            conditions_detected.add("hypertension")
        if "atorvastatin" in med_lower:
            conditions_detected.add("cardiac")

    if "creatinine" in record_text or "egfr" in record_text or "kidney" in record_text:
        conditions_detected.add("renal")
    if "hba1c" in record_text or "diabetes" in record_text or "blood sugar" in record_text:
        conditions_detected.add("diabetes")
    if "blood pressure" in record_text or "hypertension" in record_text:
        conditions_detected.add("hypertension")

    if not conditions_detected:
        conditions_detected.add("general")

    for condition in conditions_detected:
        template = CONDITION_TEMPLATES.get(condition, CONDITION_TEMPLATES["general"])
        all_diseases.extend(template["diseases"])
        all_problems.extend(template["problems"])
        all_recommendations.extend(template["recommendations"])

    # Deduplicate
    all_diseases = list(dict.fromkeys(all_diseases))
    all_problems = list(dict.fromkeys(all_problems))

    # Build summary text
    disease_str = ", ".join(all_diseases) if all_diseases else "No major diseases detected"
    med_str = ", ".join(medications) if medications else "No active medications"
    problem_str = ", ".join(all_problems)
    summary = (
        f"Patient {patient_name} presents with {disease_str}. "
        f"Currently on {med_str}. "
        f"Key concerns: {problem_str}. "
        f"{'Immediate specialist referral recommended.' if any(r.urgency == 'HIGH' for r in all_recommendations) else 'Continue current treatment plan with scheduled follow-ups.'}"
    )

    return SummarizeResponse(
        patient_name=patient_name,
        major_diseases=all_diseases,
        current_medications=medications if medications else ["No active medications"],
        recent_problems=all_problems,
        recommendations=all_recommendations,
        raw_summary=summary,
    )
