from sqlalchemy import create_engine
from sqlalchemy.orm import declarative_base, sessionmaker

SQLALCHEMY_DATABASE_URL = "sqlite:///./aihms.db"

engine = create_engine(
    SQLALCHEMY_DATABASE_URL, connect_args={"check_same_thread": False}
)
SessionLocal = sessionmaker(autocommit=False, autoflush=False, bind=engine)

Base = declarative_base()

# Dependency to get DB session
def get_db():
    db = SessionLocal()
    try:
        yield db
    finally:
        db.close()


def seed_database():
    """Populate the database with realistic demo data on first run."""
    import models
    import datetime
    import uuid

    db = SessionLocal()
    try:
        # Only seed if the database is empty
        if db.query(models.User).first():
            return

        print("[SEED] Seeding database with demo data...")

        # --- Users (doctors + patients) ---
        doctor_users = []
        doctor_data = [
            ("dr.smith@aihms.com", "Rajesh", "Smith", "Cardiology", "General Medicine", "LIC-10001"),
            ("dr.patel@aihms.com", "Anita", "Patel", "Nephrology", "Renal Sciences", "LIC-10002"),
            ("dr.kumar@aihms.com", "Vikram", "Kumar", "Orthopedics", "Surgical", "LIC-10003"),
        ]
        doctors = []
        for email, first, last, spec, dept, lic in doctor_data:
            user = models.User(
                id=str(uuid.uuid4()),
                email=email,
                password_hash="hashed_placeholder",
                role="DOCTOR",
                first_name=first,
                last_name=last,
                phone="+91-98765-00001",
            )
            db.add(user)
            db.flush()
            doctor_users.append(user)
            doc = models.Doctor(
                id=str(uuid.uuid4()),
                user_id=user.id,
                specialization=spec,
                department=dept,
                license_number=lic,
            )
            db.add(doc)
            db.flush()
            doctors.append(doc)

        # --- Patients ---
        patient_info = [
            ("sarah.j@email.com", "Sarah", "Jenkins", "MRN-001", "1985-04-12", "Female", "B+"),
            ("michael.c@email.com", "Michael", "Chen", "MRN-002", "1978-11-23", "Male", "O+"),
            ("emily.d@email.com", "Emily", "Davis", "MRN-003", "1992-07-30", "Female", "A-"),
            ("john.d@email.com", "John", "Doe", "MRN-004", "1960-01-15", "Male", "AB+"),
            ("priya.s@email.com", "Priya", "Sharma", "MRN-005", "1995-09-22", "Female", "O-"),
            ("arjun.r@email.com", "Arjun", "Reddy", "MRN-006", "1988-03-08", "Male", "A+"),
            ("meera.n@email.com", "Meera", "Nair", "MRN-007", "2000-12-01", "Female", "B-"),
            ("ravi.k@email.com", "Ravi", "Kapoor", "MRN-008", "1972-06-17", "Male", "AB-"),
            ("sana.m@email.com", "Sana", "Mirza", "MRN-009", "1990-08-05", "Female", "O+"),
            ("deepak.g@email.com", "Deepak", "Gupta", "MRN-010", "1965-11-28", "Male", "B+"),
        ]
        patients = []
        for email, first, last, mrn, dob, gender, blood in patient_info:
            user = models.User(
                id=str(uuid.uuid4()),
                email=email,
                password_hash="hashed_placeholder",
                role="PATIENT",
                first_name=first,
                last_name=last,
                phone="+91-98765-00002",
            )
            db.add(user)
            db.flush()
            patient = models.Patient(
                id=str(uuid.uuid4()),
                user_id=user.id,
                mrn=mrn,
                date_of_birth=datetime.date.fromisoformat(dob),
                gender=gender,
                blood_group=blood,
                address="123 Demo Street, Mumbai",
                emergency_contact_name=f"{first}'s Family",
                emergency_contact_phone="+91-98765-99999",
            )
            db.add(patient)
            db.flush()
            patients.append(patient)

        # --- Appointments ---
        today = datetime.date.today()
        appointment_data = [
            # Today's appointments
            (patients[0], doctors[0], today, "09:00", "WAITING", "Follow-up for blood pressure"),
            (patients[1], doctors[0], today, "09:30", "SCHEDULED", "Consultation for chest pain"),
            (patients[2], doctors[1], today, "10:15", "SCHEDULED", "Lab review"),
            (patients[3], doctors[0], today, "11:00", "SCHEDULED", "Diabetes management"),
            (patients[4], doctors[2], today, "11:30", "SCHEDULED", "Knee pain follow-up"),
            (patients[5], doctors[1], today, "14:00", "SCHEDULED", "Kidney function review"),
            (patients[6], doctors[0], today, "14:30", "SCHEDULED", "Annual checkup"),
            (patients[7], doctors[2], today, "15:00", "SCHEDULED", "Post-surgery follow-up"),
            # Past appointments (completed)
            (patients[0], doctors[0], today - datetime.timedelta(days=7), "10:00", "COMPLETED", "Initial consultation"),
            (patients[1], doctors[1], today - datetime.timedelta(days=14), "09:00", "COMPLETED", "Lab results review"),
            (patients[3], doctors[0], today - datetime.timedelta(days=3), "11:00", "COMPLETED", "Medication adjustment"),
            (patients[4], doctors[2], today - datetime.timedelta(days=10), "16:00", "COMPLETED", "X-Ray review"),
            # Future appointments
            (patients[8], doctors[0], today + datetime.timedelta(days=1), "09:00", "SCHEDULED", "New patient intake"),
            (patients[9], doctors[1], today + datetime.timedelta(days=2), "10:00", "SCHEDULED", "Renal function tests"),
            (patients[2], doctors[2], today + datetime.timedelta(days=3), "14:00", "SCHEDULED", "Physiotherapy evaluation"),
        ]
        for pat, doc, date, time_str, status, reason in appointment_data:
            hour, minute = map(int, time_str.split(":"))
            apt_dt = datetime.datetime(date.year, date.month, date.day, hour, minute)
            apt = models.Appointment(
                id=str(uuid.uuid4()),
                patient_id=pat.id,
                doctor_id=doc.id,
                appointment_date=apt_dt,
                status=status,
                reason_for_visit=reason,
            )
            db.add(apt)

        # --- Medications ---
        med_data = [
            ("Metformin 500mg", "Metformin", "Antidiabetic", "Tablet", "500mg"),
            ("Telmisartan 40mg", "Telmisartan", "Antihypertensive", "Tablet", "40mg"),
            ("Amoxicillin 250mg", "Amoxicillin", "Antibiotic", "Capsule", "250mg"),
            ("Atorvastatin 20mg", "Atorvastatin", "Statin", "Tablet", "20mg"),
            ("Paracetamol 500mg", "Paracetamol", "Analgesic", "Tablet", "500mg"),
            ("Omeprazole 20mg", "Omeprazole", "Antacid", "Capsule", "20mg"),
            ("Cetirizine 10mg", "Cetirizine", "Antihistamine", "Tablet", "10mg"),
            ("Insulin Glargine", "Insulin", "Antidiabetic", "Injection", "100 IU/mL"),
        ]
        medications = []
        for name, generic, cat, form, strength in med_data:
            med = models.Medication(
                id=str(uuid.uuid4()),
                name=name,
                generic_name=generic,
                category=cat,
                dosage_form=form,
                strength=strength,
            )
            db.add(med)
            db.flush()
            medications.append(med)

        # --- Pharmacy Stock ---
        stock_data = [
            (medications[0], "BATCH-M001", 2500, "2027-05-12", "PharmaCorp"),
            (medications[1], "BATCH-T001", 150, "2026-11-01", "MedSupply"),
            (medications[2], "BATCH-A001", 45, "2026-08-15", "AntibioTech"),
            (medications[3], "BATCH-AT01", 800, "2028-01-22", "StatinWorld"),
            (medications[4], "BATCH-P001", 3000, "2027-09-30", "PainRelief Inc"),
            (medications[5], "BATCH-O001", 600, "2027-03-15", "GastroMed"),
            (medications[6], "BATCH-C001", 1200, "2027-12-01", "AllergyFree"),
            (medications[7], "BATCH-I001", 80, "2026-10-20", "InsulinPharma"),
        ]
        for med, batch, qty, exp, supplier in stock_data:
            stock = models.PharmacyStock(
                id=str(uuid.uuid4()),
                medication_id=med.id,
                batch_number=batch,
                quantity=qty,
                expiry_date=datetime.date.fromisoformat(exp),
                supplier=supplier,
            )
            db.add(stock)

        # --- Prescriptions ---
        prescription_data = [
            (patients[0], doctors[0], medications[1], "Take 1 tablet daily in the morning", 30, "ACTIVE"),
            (patients[3], doctors[0], medications[0], "Take 1 tablet twice daily after meals", 90, "ACTIVE"),
            (patients[3], doctors[0], medications[1], "Take 1 tablet daily at bedtime", 60, "ACTIVE"),
            (patients[7], doctors[2], medications[4], "Take 1 tablet every 6 hours as needed", 7, "ACTIVE"),
            (patients[1], doctors[1], medications[5], "Take 1 capsule before breakfast", 14, "COMPLETED"),
        ]
        for pat, doc, med, instructions, days, status in prescription_data:
            rx = models.Prescription(
                id=str(uuid.uuid4()),
                patient_id=pat.id,
                doctor_id=doc.id,
                medication_id=med.id,
                dosage_instructions=instructions,
                duration_days=days,
                status=status,
            )
            db.add(rx)

        db.commit()
        print("[OK] Database seeded successfully!")
    except Exception as e:
        db.rollback()
        print(f"[ERROR] Seeding failed: {e}")
        raise
    finally:
        db.close()
