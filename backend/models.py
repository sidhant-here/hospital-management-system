from sqlalchemy import Column, String, Date, Numeric, ForeignKey, DateTime
from sqlalchemy.orm import relationship
import uuid
import datetime
from database import Base

def generate_uuid():
    return str(uuid.uuid4())

class User(Base):
    __tablename__ = "users"

    id = Column(String, primary_key=True, default=generate_uuid)
    email = Column(String, unique=True, index=True, nullable=False)
    password_hash = Column(String, nullable=False)
    role = Column(String, nullable=False)
    first_name = Column(String, nullable=False)
    last_name = Column(String, nullable=False)
    phone = Column(String)
    created_at = Column(DateTime, default=datetime.datetime.utcnow)
    
    patients = relationship("Patient", back_populates="user")
    doctor = relationship("Doctor", back_populates="user", uselist=False)

class Patient(Base):
    __tablename__ = "patients"

    id = Column(String, primary_key=True, default=generate_uuid)
    user_id = Column(String, ForeignKey("users.id"))
    mrn = Column(String, unique=True, nullable=False)
    date_of_birth = Column(Date, nullable=False)
    gender = Column(String)
    blood_group = Column(String)
    address = Column(String)
    emergency_contact_name = Column(String)
    emergency_contact_phone = Column(String)
    
    user = relationship("User", back_populates="patients")
    appointments = relationship("Appointment", back_populates="patient")

class Doctor(Base):
    __tablename__ = "doctors"

    id = Column(String, primary_key=True, default=generate_uuid)
    user_id = Column(String, ForeignKey("users.id"))
    specialization = Column(String, nullable=False)
    department = Column(String, nullable=False)
    license_number = Column(String, unique=True, nullable=False)
    
    user = relationship("User", back_populates="doctor")
    appointments = relationship("Appointment", back_populates="doctor")

class Appointment(Base):
    __tablename__ = "appointments"

    id = Column(String, primary_key=True, default=generate_uuid)
    patient_id = Column(String, ForeignKey("patients.id"))
    doctor_id = Column(String, ForeignKey("doctors.id"))
    appointment_date = Column(DateTime, nullable=False)
    status = Column(String, default="SCHEDULED")
    reason_for_visit = Column(String)
    
    patient = relationship("Patient", back_populates="appointments")
    doctor = relationship("Doctor", back_populates="appointments")

class Medication(Base):
    __tablename__ = "medications"

    id = Column(String, primary_key=True, default=generate_uuid)
    name = Column(String, unique=True, nullable=False)
    generic_name = Column(String)
    category = Column(String)
    dosage_form = Column(String) # e.g., Tablet, Syrup
    strength = Column(String)    # e.g., 500mg
    
    stocks = relationship("PharmacyStock", back_populates="medication")
    prescriptions = relationship("Prescription", back_populates="medication")

class PharmacyStock(Base):
    __tablename__ = "pharmacy_stocks"

    id = Column(String, primary_key=True, default=generate_uuid)
    medication_id = Column(String, ForeignKey("medications.id"))
    batch_number = Column(String, nullable=False)
    quantity = Column(Numeric, nullable=False, default=0)
    expiry_date = Column(Date, nullable=False)
    supplier = Column(String)
    last_restocked = Column(DateTime, default=datetime.datetime.utcnow)
    
    medication = relationship("Medication", back_populates="stocks")

class Prescription(Base):
    __tablename__ = "prescriptions"

    id = Column(String, primary_key=True, default=generate_uuid)
    patient_id = Column(String, ForeignKey("patients.id"))
    doctor_id = Column(String, ForeignKey("doctors.id"))
    medication_id = Column(String, ForeignKey("medications.id"))
    dosage_instructions = Column(String, nullable=False)
    duration_days = Column(Numeric)
    date_prescribed = Column(DateTime, default=datetime.datetime.utcnow)
    status = Column(String, default="ACTIVE") # ACTIVE, COMPLETED, DISPENSED
    
    patient = relationship("Patient")
    doctor = relationship("Doctor")
    medication = relationship("Medication", back_populates="prescriptions")
