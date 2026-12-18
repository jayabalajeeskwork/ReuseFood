
from django.db import models
from django.contrib.auth.models import AbstractBaseUser, BaseUserManager
from django.utils import timezone


class UserManager(BaseUserManager):

    def create_user(self, email, full_name, password=None, role='VOLUNTEER'):
        if not email:
            raise ValueError("Email is required")

        user = self.model(
            email=self.normalize_email(email),
            full_name=full_name,
            role=role
        )

        user.set_password(password)
        user.save(using=self._db)
        return user

    def create_superuser(self, email, full_name, password=None):
        return self.create_user(
            email=email,
            full_name=full_name,
            password=password,
            role='ADMIN'
        )


class User(AbstractBaseUser):

    ROLE_CHOICES = [
        ('ADMIN', 'Admin'),
        ('VOLUNTEER', 'Volunteer'),
        ('RESTAURANT', 'Restaurant'),
    ]

    full_name = models.CharField(max_length=150)
    email = models.EmailField(unique=True)

    role = models.CharField(
        max_length=20,
        choices=ROLE_CHOICES
    )

    is_active = models.BooleanField(default=True)
    is_staff = models.BooleanField(default=False)

    date_joined = models.DateTimeField(default=timezone.now)

    objects = UserManager()

    USERNAME_FIELD = 'email'
    REQUIRED_FIELDS = ['full_name']

    def __str__(self):
        return f"{self.full_name} ({self.role})"


class VolunteerProfile(models.Model):

    user = models.OneToOneField(
        User,
        on_delete=models.CASCADE,
        related_name='volunteer_profile'
    )

    phone = models.CharField(max_length=15)
    aadhaar_number = models.CharField(max_length=12)

    has_vehicle = models.BooleanField(default=False)

    vehicle_number = models.CharField(
        max_length=20,
        blank=True
    )

    club_name = models.CharField(
        max_length=150,
        blank=True
    )

    address = models.TextField()
    district = models.CharField(max_length=100)
    state = models.CharField(max_length=100)
    pincode = models.CharField(max_length=10)

    landmark = models.CharField(
        max_length=200,
        blank=True
    )

    def __str__(self):
        return self.user.full_name


class RestaurantProfile(models.Model):

    user = models.OneToOneField(
        User,
        on_delete=models.CASCADE,
        related_name='restaurant_profile'
    )

    owner_name = models.CharField(max_length=150)
    phone = models.CharField(max_length=15)
    owner_mobile = models.CharField(max_length=15)

    founded_on = models.DateField()
    fssai_number = models.CharField(max_length=50)

    address = models.TextField()
    district = models.CharField(max_length=100)
    state = models.CharField(max_length=100)
    pincode = models.CharField(max_length=10)

    landmark = models.CharField(
        max_length=200,
        blank=True
    )

    def __str__(self):
        return self.user.full_name
