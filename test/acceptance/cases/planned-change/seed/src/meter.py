"""Parking fees."""
import math

RATE_CENTS_PER_HOUR = 250
FREE_MINUTES = 10


def fee_cents(minutes: int) -> int:
    """The fee in cents for a stay of `minutes`."""
    if minutes < 0:
        raise ValueError("minutes must not be negative")
    if minutes <= FREE_MINUTES:
        return 0
    return math.ceil(minutes / 60) * RATE_CENTS_PER_HOUR
