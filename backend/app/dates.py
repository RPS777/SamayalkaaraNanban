from datetime import date, datetime, timedelta, timezone

INDIA = timezone(timedelta(hours=5, minutes=30))  # India never changes its clocks


def india_today() -> date:
    return datetime.now(INDIA).date()
