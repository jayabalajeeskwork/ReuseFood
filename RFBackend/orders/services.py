from django.utils import timezone

from .models import FoodOrder


def expire_food_orders():
    """
    Update food orders whose expiry time has passed.
    """

    current_time = timezone.now()

    expired_count = FoodOrder.objects.filter(
        status="ACTIVE",
        expires_at__lte=current_time
    ).update(
        status="EXPIRED"
    )

    not_picked_up_count = FoodOrder.objects.filter(
        status="IN_PROCESS",
        expires_at__lte=current_time
    ).update(
        status="NOT_PICKED_UP"
    )

    return {
        "expired": expired_count,
        "not_picked_up": not_picked_up_count
    }