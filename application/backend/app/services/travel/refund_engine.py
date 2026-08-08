"""
Implements Tripo's synthetic cancellation & refund calculation rules exactly as
specified in POLICY 4 (Synthetic Default Cancellation Rules) and POLICY 5 (Refund
Calculation Policy) of the Tripo policy pack
(app/data/knowledge_base/policies.txt).

These are explicitly test/demo defaults — POLICY 4's own preamble states they are
"for application testing only" and may be overridden by provider-specific
policies. A booking-specific or provider-specific policy shown at checkout always
takes precedence over these defaults in a real deployment (POLICY 25 — Policy
Priority). Nothing here fabricates availability or promises a refund the policy
doesn't support (POLICY 23.3).
"""
from dataclasses import dataclass
from datetime import datetime, date, time, timedelta
from typing import Optional

POLICY_VERSION = "TRIPO-POLICY-001 v1.0"

# Synthetic default free-cancellation deadlines used when a booking doesn't carry
# its own provider-specific deadline (POLICY 3.5 requires this default NOT be
# represented to users as "free cancellation" — it's an internal calculation input only).
_HOTEL_FREE_CANCELLATION_HOURS = 48
_CAR_RENTAL_FREE_CANCELLATION_HOURS = 48

_DEFAULT_SLOT_TIME = {"morning": time(9, 0), "afternoon": time(14, 0), "evening": time(19, 0)}


def _category_to_product_type(category: str) -> str:
    category = (category or "").lower()
    if category == "flight":
        return "FLIGHT"
    if category in ("hotel_checkin", "hotel_checkout", "hotel"):
        return "HOTEL"
    if category == "car_rental":
        return "CAR_RENTAL"
    return "ACTIVITY"


def _service_datetime(itinerary_departure: date, item_day: int, item_start_time: Optional[time], item_time_slot: str) -> datetime:
    service_date = itinerary_departure + timedelta(days=max(item_day, 1) - 1)
    service_time = item_start_time or _DEFAULT_SLOT_TIME.get(item_time_slot, time(9, 0))
    return datetime.combine(service_date, service_time)


@dataclass
class RefundCalculation:
    product_type: str
    rule_applied: str
    hours_until_service: float
    refund_percentage: float
    eligible_paid_amount: float
    provider_penalty_usd: float
    non_refundable_tripo_fee_usd: float
    eligible_refund_usd: float
    final_refund_usd: float
    policy_version: str
    is_no_show: bool
    notes: str


def _flight_tier(hours_until: float):
    if hours_until > 72:
        return 1.0, "FLIGHT-A", "More than 72 hours before departure: fully refundable subject to non-refundable Tripo fees (POLICY 4-FLIGHT-A)."
    if hours_until > 24:
        return 0.5, "FLIGHT-B", "24-72 hours before departure: provider retains 50% of the eligible fare (POLICY 4-FLIGHT-B)."
    return 0.0, "FLIGHT-C", "Less than 24 hours before departure: 0% refund unless fare rules state otherwise (POLICY 4-FLIGHT-C)."


def _hotel_tier(hours_until: float, total_nights: int):
    total_nights = max(1, total_nights)
    if hours_until >= _HOTEL_FREE_CANCELLATION_HOURS:
        return 1.0, "HOTEL-A", f"Cancelled before the {_HOTEL_FREE_CANCELLATION_HOURS}h synthetic free-cancellation deadline: 100% of the eligible prepaid room amount refundable (POLICY 4-HOTEL-A)."
    hours_after_deadline = _HOTEL_FREE_CANCELLATION_HOURS - hours_until
    if hours_after_deadline <= 24:
        one_night_penalty_pct = 1.0 / total_nights
        return max(0.0, 1.0 - one_night_penalty_pct), "HOTEL-B", "Cancelled 0-24 hours after the free-cancellation deadline: 1-night penalty applied (POLICY 4-HOTEL-B)."
    return 0.5, "HOTEL-C", "Cancelled 24-48 hours after the free-cancellation deadline: 50% penalty where the synthetic rate supports it (POLICY 4-HOTEL-C)."


def _car_rental_tier(hours_until: float):
    if hours_until >= _CAR_RENTAL_FREE_CANCELLATION_HOURS:
        return 1.0, "CAR_RENTAL-A", f"Cancelled before the {_CAR_RENTAL_FREE_CANCELLATION_HOURS}h synthetic deadline: 100% eligible refund (POLICY 4-CAR_RENTAL-A)."
    if hours_until > 24:
        return 0.5, "CAR_RENTAL-B", "After deadline but more than 24 hours before pickup: 50% eligible refund (POLICY 4-CAR_RENTAL-B)."
    return 0.0, "CAR_RENTAL-C", "Within 24 hours of pickup: 0% eligible refund (POLICY 4-CAR_RENTAL-C)."


def _activity_tier(hours_until: float):
    if hours_until > 48:
        return 1.0, "ACTIVITY-A", "More than 48 hours before start: 100% eligible refund (POLICY 4-ACTIVITY-A)."
    if hours_until >= 24:
        return 0.5, "ACTIVITY-B", "24-48 hours before start: 50% eligible refund (POLICY 4-ACTIVITY-B)."
    return 0.0, "ACTIVITY-C", "Less than 24 hours before start: 0% eligible refund (POLICY 4-ACTIVITY-C)."


def calculate_refund(
    *,
    category: str,
    price_usd: float,
    itinerary_departure_date: date,
    item_day: int,
    item_start_time: Optional[time],
    item_time_slot: str,
    is_non_refundable_rate: bool = False,
    tripo_service_fee_usd: float = 0.0,
    provider_cancelled: bool = False,
    total_nights: int = 1,
    now: Optional[datetime] = None,
) -> RefundCalculation:
    """Computes the eligible/final refund for cancelling one booked itinerary item,
    following POLICY 4's per-product-type cancellation matrix and POLICY 5's refund
    formula:
        Refund = Eligible Paid Amount - Provider Cancellation Penalty
                 - Non-refundable Tripo Fees (+ other deductions/adjustments, not yet modeled)
    Never refunds more than the amount actually paid (POLICY 5.2)."""
    now = now or datetime.utcnow()
    product_type = _category_to_product_type(category)
    service_dt = _service_datetime(itinerary_departure_date, item_day, item_start_time, item_time_slot)
    hours_until = (service_dt - now).total_seconds() / 3600.0
    is_no_show = hours_until < 0 and not provider_cancelled

    eligible_paid_amount = round(float(price_usd or 0), 2)

    if provider_cancelled:
        refund_pct, rule, notes = 1.0, f"{product_type}-PROVIDER_CANCEL", (
            "Provider-initiated cancellation: 100% of the amount is refundable by the provider, "
            "subject to provider settlement and applicable law (POLICY 4-E / POLICY 9)."
        )
    elif product_type == "HOTEL" and is_non_refundable_rate:
        refund_pct, rule, notes = 0.0, "HOTEL-D", "Non-refundable rate: 0% unless the provider or applicable law permits otherwise (POLICY 4-HOTEL-D)."
    elif is_no_show:
        refund_pct, rule, notes = 0.0, f"{product_type}-NO_SHOW", "Service start has already passed without a prior cancellation — treated as a no-show; 0% refund by default (POLICY 4/8)."
    elif product_type == "FLIGHT":
        refund_pct, rule, notes = _flight_tier(hours_until)
    elif product_type == "HOTEL":
        refund_pct, rule, notes = _hotel_tier(hours_until, total_nights)
    elif product_type == "CAR_RENTAL":
        refund_pct, rule, notes = _car_rental_tier(hours_until)
    else:
        refund_pct, rule, notes = _activity_tier(hours_until)

    provider_penalty_usd = round(eligible_paid_amount * (1 - refund_pct), 2)
    tripo_fee = round(float(tripo_service_fee_usd or 0), 2)

    # POLICY 5.1: Refund = Eligible Paid - Provider Penalty - Non-refundable Tripo Fees (+ adjustments, none modeled).
    # POLICY 5.2: never refund more than the amount actually paid.
    eligible_refund_usd = max(0.0, round(eligible_paid_amount - provider_penalty_usd, 2))
    final_refund_usd = max(0.0, min(eligible_paid_amount, round(eligible_refund_usd - tripo_fee, 2)))

    return RefundCalculation(
        product_type=product_type,
        rule_applied=rule,
        hours_until_service=round(hours_until, 2),
        refund_percentage=refund_pct,
        eligible_paid_amount=eligible_paid_amount,
        provider_penalty_usd=provider_penalty_usd,
        non_refundable_tripo_fee_usd=tripo_fee,
        eligible_refund_usd=eligible_refund_usd,
        final_refund_usd=final_refund_usd,
        policy_version=POLICY_VERSION,
        is_no_show=is_no_show,
        notes=notes,
    )
