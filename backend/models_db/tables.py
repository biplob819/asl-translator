import uuid
from datetime import datetime, timezone

from sqlalchemy import Integer, REAL, Text
from sqlalchemy.orm import Mapped, mapped_column

from core.database import Base


def _utc_now() -> str:
    return datetime.now(timezone.utc).isoformat()


def _new_uuid() -> str:
    return str(uuid.uuid4())


class Setting(Base):
    __tablename__ = "settings"

    id: Mapped[str] = mapped_column(Text, primary_key=True, default=_new_uuid)
    key: Mapped[str] = mapped_column(Text, unique=True, nullable=False)
    value: Mapped[str] = mapped_column(Text, nullable=False)
    updated_at: Mapped[str] = mapped_column(Text, nullable=False, default=_utc_now)


class RecognitionHistory(Base):
    __tablename__ = "recognition_history"

    id: Mapped[str] = mapped_column(Text, primary_key=True, default=_new_uuid)
    text: Mapped[str] = mapped_column(Text, nullable=False)
    mode: Mapped[str] = mapped_column(Text, nullable=False)
    confidence_avg: Mapped[float] = mapped_column(REAL, nullable=False)
    signs_count: Mapped[int] = mapped_column(Integer, nullable=False)
    created_at: Mapped[str] = mapped_column(Text, nullable=False, default=_utc_now)
