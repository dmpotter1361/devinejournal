from fastapi import APIRouter, Depends
from sqlalchemy.orm import Session
from ..database import get_db
from ..schemas import DailyCard
from .. import models
from ..jwt import current_user

router = APIRouter(prefix="/daily-card", tags=["daily_card"])


@router.get("", response_model=DailyCard)
def get_daily_card(user: models.User = Depends(current_user)):
    """The user's persisted Card of the Day — same on every device for the day."""
    return DailyCard(date=user.daily_card_date, name=user.daily_card_name)


@router.put("", response_model=DailyCard)
def set_daily_card(
    body: DailyCard,
    db: Session = Depends(get_db),
    user: models.User = Depends(current_user),
):
    """Lock in today's draw. The client owns the notion of 'today' (local date)."""
    user.daily_card_date = body.date
    user.daily_card_name = body.name
    db.commit()
    return DailyCard(date=user.daily_card_date, name=user.daily_card_name)
