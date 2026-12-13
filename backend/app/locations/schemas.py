from typing import Annotated

from pydantic import Field, StringConstraints, model_validator

from app.common import InputModel, OutputModel

Text120 = Annotated[str, StringConstraints(strip_whitespace=True, min_length=1, max_length=120)]
Text255 = Annotated[str, StringConstraints(strip_whitespace=True, min_length=1, max_length=255)]
Text80 = Annotated[str, StringConstraints(strip_whitespace=True, min_length=1, max_length=80)]


class LocationCreate(InputModel):
    name: Text120
    address: Text255
    district: Text80
    working_hours: Text80
    phone: str | None = Field(default=None, max_length=32)
    is_active: bool = True


class LocationUpdate(InputModel):
    name: Text120 | None = None
    address: Text255 | None = None
    district: Text80 | None = None
    working_hours: Text80 | None = None
    phone: str | None = Field(default=None, max_length=32)
    is_active: bool | None = None

    @model_validator(mode="after")
    def reject_null_required_fields(self) -> "LocationUpdate":
        for field in self.model_fields_set - {"phone"}:
            if getattr(self, field) is None:
                raise ValueError(f"{field} cannot be null")
        return self


class LocationResponse(OutputModel):
    id: int
    name: str
    address: str
    district: str
    working_hours: str
    phone: str | None
    is_active: bool
