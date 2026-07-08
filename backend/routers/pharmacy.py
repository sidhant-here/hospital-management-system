from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session
from pydantic import BaseModel
from typing import List
from datetime import date, timedelta
from database import get_db
import models

router = APIRouter(prefix="/api/pharmacy", tags=["Pharmacy & Inventory"])

REORDER_LEVELS = {
    "Antidiabetic": 500,
    "Antihypertensive": 200,
    "Antibiotic": 100,
    "Statin": 300,
    "Analgesic": 500,
    "Antacid": 200,
    "Antihistamine": 300,
}


class StockItem(BaseModel):
    id: str
    name: str
    category: str
    current_stock: int
    reorder_level: int
    expiry_date: str


class AIPredictionAlert(BaseModel):
    medication_name: str
    predicted_depletion_days: int
    confidence_score: float
    recommendation: str
    urgency: str  # "CRITICAL", "WARNING", "INFO"


class PharmacyDashboardResponse(BaseModel):
    total_items: int
    low_stock_count: int
    expiring_soon_count: int
    inventory: List[StockItem]
    ai_predictions: List[AIPredictionAlert]


class ReorderRequest(BaseModel):
    medication_name: str
    quantity: int = 500


class ReorderResponse(BaseModel):
    success: bool
    message: str
    new_stock: int


class AddStockRequest(BaseModel):
    medication_name: str
    category: str
    batch_number: str
    quantity: int
    expiry_date: str  # ISO date
    supplier: str


@router.get("/dashboard", response_model=PharmacyDashboardResponse)
def get_pharmacy_dashboard(db: Session = Depends(get_db)):
    stocks = db.query(models.PharmacyStock).all()
    today = date.today()
    soon = today + timedelta(days=30)

    inventory = []
    low_stock_count = 0
    expiring_soon_count = 0
    ai_predictions = []

    for stock in stocks:
        med = db.query(models.Medication).filter(models.Medication.id == stock.medication_id).first()
        if not med:
            continue

        reorder_level = REORDER_LEVELS.get(med.category, 200)
        current = int(stock.quantity)
        is_low = current <= reorder_level
        is_expiring = stock.expiry_date <= soon

        if is_low:
            low_stock_count += 1
        if is_expiring:
            expiring_soon_count += 1

        inventory.append(
            StockItem(
                id=stock.id,
                name=med.name,
                category=med.category or "General",
                current_stock=current,
                reorder_level=reorder_level,
                expiry_date=stock.expiry_date.isoformat(),
            )
        )

        # Generate AI prediction for low-stock items
        if is_low:
            # Simulate AI depletion prediction based on current stock vs threshold
            daily_usage = max(reorder_level // 30, 1)
            predicted_days = max(current // daily_usage, 1)
            confidence = round(min(0.95, 0.7 + (reorder_level - current) / reorder_level * 0.25), 2)

            urgency = "CRITICAL" if predicted_days <= 5 else "WARNING"
            ai_predictions.append(
                AIPredictionAlert(
                    medication_name=med.name,
                    predicted_depletion_days=predicted_days,
                    confidence_score=confidence,
                    recommendation=f"Reorder {reorder_level} units immediately. Current stock ({current}) is {'critically' if urgency == 'CRITICAL' else 'dangerously'} below minimum threshold ({reorder_level}).",
                    urgency=urgency,
                )
            )

    return PharmacyDashboardResponse(
        total_items=len(inventory),
        low_stock_count=low_stock_count,
        expiring_soon_count=expiring_soon_count,
        inventory=inventory,
        ai_predictions=ai_predictions,
    )


@router.post("/reorder", response_model=ReorderResponse)
def reorder_stock(data: ReorderRequest, db: Session = Depends(get_db)):
    """Simulate an auto-reorder by increasing the stock quantity."""
    med = db.query(models.Medication).filter(models.Medication.name == data.medication_name).first()
    if not med:
        raise HTTPException(status_code=404, detail=f"Medication '{data.medication_name}' not found")

    stock = db.query(models.PharmacyStock).filter(models.PharmacyStock.medication_id == med.id).first()
    if not stock:
        raise HTTPException(status_code=404, detail="Stock record not found")

    old_qty = int(stock.quantity)
    stock.quantity = old_qty + data.quantity
    db.commit()

    return ReorderResponse(
        success=True,
        message=f"Successfully reordered {data.quantity} units of {data.medication_name}.",
        new_stock=int(stock.quantity),
    )


@router.post("/add-stock", response_model=StockItem, status_code=201)
def add_stock(data: AddStockRequest, db: Session = Depends(get_db)):
    """Add new stock entry for an existing or new medication."""
    import uuid

    med = db.query(models.Medication).filter(models.Medication.name == data.medication_name).first()
    if not med:
        med = models.Medication(
            id=str(uuid.uuid4()),
            name=data.medication_name,
            category=data.category,
            dosage_form="Tablet",
            strength="N/A",
        )
        db.add(med)
        db.flush()

    stock = models.PharmacyStock(
        id=str(uuid.uuid4()),
        medication_id=med.id,
        batch_number=data.batch_number,
        quantity=data.quantity,
        expiry_date=date.fromisoformat(data.expiry_date),
        supplier=data.supplier,
    )
    db.add(stock)
    db.commit()

    return StockItem(
        id=stock.id,
        name=med.name,
        category=med.category or data.category,
        current_stock=data.quantity,
        reorder_level=REORDER_LEVELS.get(data.category, 200),
        expiry_date=data.expiry_date,
    )
