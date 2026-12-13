from alembic import context

from app.auth import models as auth_models  # noqa: F401
from app.bookings import models as booking_models  # noqa: F401
from app.cars import models as car_models  # noqa: F401
from app.db import Base, get_engine
from app.locations import models as locations_models  # noqa: F401
from app.notifications import models as notifications_models  # noqa: F401
from app.reviews import models as reviews_models  # noqa: F401

target_metadata = Base.metadata

if context.is_offline_mode():
    context.configure(
        url=get_engine().url,
        target_metadata=target_metadata,
        literal_binds=True,
        dialect_opts={"paramstyle": "named"},
    )
    with context.begin_transaction():
        context.run_migrations()
else:
    with get_engine().connect() as connection:
        context.configure(connection=connection, target_metadata=target_metadata)
        with context.begin_transaction():
            context.run_migrations()
