
from django.conf import settings
from django.db import models
from django.core.validators import (
    MinValueValidator,
    MaxValueValidator,
)


class RestaurantOrderCounter(models.Model):
    restaurant = models.ForeignKey(
        settings.AUTH_USER_MODEL,
        on_delete=models.CASCADE,
        related_name="order_counters",
    )
    year_month = models.CharField(max_length=6)
    last_sequence = models.PositiveIntegerField(default=0)

    class Meta:
        constraints = [
            models.UniqueConstraint(
                fields=["restaurant", "year_month"],
                name="unique_restaurant_month_counter",
            )
        ]

    def __str__(self):
        return f"{self.restaurant_id}-{self.year_month}"


class FoodOrder(models.Model):

    class Status(models.TextChoices):
        ACTIVE = "ACTIVE", "Active"
        IN_PROCESS = "IN_PROCESS", "In Process"
        COMPLETED = "COMPLETED", "Completed"
        NOT_PICKED_UP = "NOT_PICKED_UP", "Not Picked Up"
        EXPIRED = "EXPIRED", "Expired"

    restaurant = models.ForeignKey(
        settings.AUTH_USER_MODEL,
        on_delete=models.CASCADE,
        related_name="food_orders",
    )

    order_code = models.CharField(
        max_length=30,
        unique=True,
    )

    status = models.CharField(
        max_length=20,
        choices=Status.choices,
        default=Status.ACTIVE,
    )

    expiry_hours = models.PositiveSmallIntegerField(
        validators=[
            MinValueValidator(1),
            MaxValueValidator(4),
        ]
    )

    created_at = models.DateTimeField(auto_now_add=True)
    expires_at = models.DateTimeField()

    pickup_address = models.TextField()
    pickup_district = models.CharField(max_length=100)
    pickup_state = models.CharField(max_length=100)
    pickup_pincode = models.CharField(max_length=6)
    pickup_landmark = models.CharField(
        max_length=255,
        blank=True,
        null=True,
    )

    accepted_by = models.ForeignKey(
        settings.AUTH_USER_MODEL,
        on_delete=models.SET_NULL,
        related_name="accepted_food_orders",
        blank=True,
        null=True,
    )

    accepted_at = models.DateTimeField(blank=True, null=True)
    completed_at = models.DateTimeField(blank=True, null=True)

    def __str__(self):
        return self.order_code


class FoodOrderItem(models.Model):

    UNIT_CHOICES = [
        ("Plates", "Plates"),
        ("Pieces", "Pieces"),
        ("Packets", "Packets"),
        ("Kg", "Kg"),
        ("Litres", "Litres"),
        ("Boxes", "Boxes"),
        ("Other", "Other"),
    ]

    order = models.ForeignKey(
        FoodOrder,
        on_delete=models.CASCADE,
        related_name="items",
    )

    food_name = models.CharField(max_length=150)

    quantity = models.DecimalField(
        max_digits=10,
        decimal_places=2,
        validators=[MinValueValidator(0.01)],
    )

    unit = models.CharField(
        max_length=20,
        choices=UNIT_CHOICES,
    )

    def __str__(self):
        return f"{self.food_name} - {self.quantity} {self.unit}"


class FoodOrderContact(models.Model):

    order = models.ForeignKey(
        FoodOrder,
        on_delete=models.CASCADE,
        related_name="contacts",
    )

    person_number = models.PositiveSmallIntegerField(
        validators=[
            MinValueValidator(1),
            MaxValueValidator(3),
        ]
    )

    name = models.CharField(max_length=150)
    mobile = models.CharField(max_length=15)

    class Meta:
        constraints = [
            models.UniqueConstraint(
                fields=["order", "person_number"],
                name="unique_order_contact_person",
            )
        ]

    def __str__(self):
        return f"{self.order.order_code} - Person {self.person_number}"

class PickupAttempt(models.Model):
    RESULT_CHOICES = [
        ("COMPLETED", "Completed"),
        ("NOT_PICKED_UP", "Not Picked Up"),
    ]

    order = models.ForeignKey(
        FoodOrder,
        on_delete=models.CASCADE,
        related_name="pickup_attempts"
    )

    volunteer = models.ForeignKey(
        "users.User",
        on_delete=models.SET_NULL,
        null=True,
        blank=True,
        related_name="pickup_attempts"
    )

    result = models.CharField(
        max_length=20,
        choices=RESULT_CHOICES
    )

    attempted_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        ordering = ["-attempted_at"]

    def __str__(self):
        return f"{self.order.order_code} - {self.result}"


class PlatformSettings(models.Model):
    platform_name = models.CharField(
        max_length=150,
        default="ReuseFood"
    )

    contact_email = models.EmailField(blank=True)
    contact_phone = models.CharField(max_length=15, blank=True)

    default_expiry_hours = models.PositiveSmallIntegerField(
        default=4,
        validators=[
            MinValueValidator(1),
            MaxValueValidator(4),
        ]
    )

    allowed_expiry_hours = models.JSONField(
        default=list
    )

    updated_at = models.DateTimeField(auto_now=True)

    def save(self, *args, **kwargs):
        self.pk = 1
        super().save(*args, **kwargs)

    def __str__(self):
        return self.platform_name
