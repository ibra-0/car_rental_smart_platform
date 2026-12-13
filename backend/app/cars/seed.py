from secrets import token_hex, token_urlsafe

from sqlalchemy import select
from sqlalchemy.orm import Session

from app.auth.models import User
from app.auth.security import password_hash
from app.bookings.models import Booking  # noqa: F401 - registers the review foreign key target
from app.cars.models import Car
from app.cars.schemas import CarCreate
from app.locations.models import Location
from app.reviews.models import Review

DEMO_CARS = [
    ("Hyundai", "Accent", "economy", 1200, 12000),
    ("Kia", "Rio", "economy", 1300, 13000),
    ("Chevrolet", "Cobalt", "economy", 1000, 10000),
    ("Volkswagen", "Polo", "economy", 1400, 14000),
    ("Toyota", "Camry", "comfort", 2500, 25000),
    ("Hyundai", "Sonata", "comfort", 2200, 22000),
    ("Kia", "K5", "comfort", 2400, 24000),
    ("Skoda", "Octavia", "comfort", 2000, 20000),
    ("Toyota", "RAV4", "suv", 3000, 30000),
    ("Hyundai", "Tucson", "suv", 2800, 28000),
    ("Kia", "Sportage", "suv", 2900, 29000),
    ("Nissan", "X-Trail", "suv", 2700, 27000),
]


def seed_cars(db: Session) -> int:
    if db.scalar(select(Car.id).limit(1)) is not None:
        raise SystemExit("Catalog is not empty; no demo cars were added")
    cars = {}
    for brand, model, car_class, hourly, daily in DEMO_CARS:
        data = CarCreate(
            brand=brand,
            model=model,
            year=2024,
            car_class=car_class,
            transmission="automatic",
            seats=5,
            description=f"Demo {brand} {model} for city trips and longer rentals in Almaty.",
            image_url="https://images.unsplash.com/photo-1494976388531-d1058494cdd8?w=1200",
            hourly_price=hourly,
            daily_price=daily,
        )
        cars[model] = Car(**data.model_dump(mode="json"))
    db.add_all(cars.values())
    if db.scalar(select(Location.id).limit(1)) is None:
        db.add_all(
            [
                Location(
                    name="Almaty Airport",
                    address="Mailin Street 2",
                    district="Turksib",
                    working_hours="24/7",
                ),
                Location(
                    name="Dostyk Plaza",
                    address="Samal-2, 111",
                    district="Medeu",
                    working_hours="10:00–22:00",
                ),
                Location(
                    name="Esentai Mall",
                    address="Al-Farabi Avenue 77/8",
                    district="Bostandyk",
                    working_hours="10:00–22:00",
                ),
                Location(
                    name="Mega Alma-Ata",
                    address="Rozybakiev Street 247A",
                    district="Bostandyk",
                    working_hours="10:00–22:00",
                ),
            ]
        )
    reviewer = User(
        name="Demo reviewer",
        email=f"demo-reviews-{token_hex(8)}@example.com",
        password_hash=password_hash.hash(token_urlsafe()),
    )
    db.add_all(
        [
            Review(
                user=reviewer,
                car=cars["Camry"],
                rating=5,
                comment="Demo review: Toyota Camry pickup at Almaty Airport.",
            ),
            Review(
                user=reviewer,
                car=cars["RAV4"],
                rating=4,
                comment="Demo review: Toyota RAV4 pickup in Almaty.",
            ),
        ]
    )
    db.commit()
    return len(DEMO_CARS)
