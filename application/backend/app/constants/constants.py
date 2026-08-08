from enum import IntEnum, Enum

class AccountStatus(IntEnum):
    PENDING = 0
    ACTIVE = 1
    INACTIVE = 2
    SUSPENDED = 3
    DELETED = 4

class UserRole(IntEnum):
    USER = 1
    ADMIN = 2
    SUPER_ADMIN = 3

class NotificationType(IntEnum):
    SYSTEM = 1
    BOOKING = 2
    DISRUPTION = 3

class Gender(str, Enum):
    PREFER_NOT_TO_SAY = "PREFER_NOT_TO_SAY"
    MALE = "MALE"
    FEMALE = "FEMALE"
    OTHER = "OTHER"

class TravelerType(str, Enum):
    SOLO = "SOLO"
    COUPLE = "COUPLE"
    FAMILY = "FAMILY"
    GROUP = "GROUP"
    BUSINESS = "BUSINESS"

class PacePreference(str, Enum):
    RELAXED = "RELAXED"
    MODERATE = "MODERATE"
    PACKED = "PACKED"

class BudgetTier(str, Enum):
    BUDGET = "BUDGET"
    MID_RANGE = "MID_RANGE"
    LUXURY = "LUXURY"

class BookingStatus(str, Enum):
    DRAFT = "DRAFT"
    CONFIRMED = "CONFIRMED"
    CANCELLED = "CANCELLED"
    COMPLETED = "COMPLETED"

class DisruptionType(str, Enum):
    FLIGHT_DELAY = "FLIGHT_DELAY"
    FLIGHT_CANCEL = "FLIGHT_CANCEL"
    WEATHER_ALERT = "WEATHER_ALERT"
    VENUE_CLOSED = "VENUE_CLOSED"
    PRICE_CHANGE = "PRICE_CHANGE"

class DisruptionSeverity(str, Enum):
    LOW = "LOW"
    MEDIUM = "MEDIUM"
    HIGH = "HIGH"
    CRITICAL = "CRITICAL"
