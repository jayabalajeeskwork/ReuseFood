
from rest_framework import serializers
from django.db import transaction
from users.models import User, VolunteerProfile


class VolunteerRegisterSerializer(serializers.Serializer):

    full_name = serializers.CharField(max_length=150)
    email = serializers.EmailField()
    phone = serializers.CharField(max_length=15)
    password = serializers.CharField(
        min_length=8,
        write_only=True
    )

    aadhaar_number = serializers.RegexField(
        regex=r'^\d{12}$'
    )

    has_vehicle = serializers.BooleanField(default=False)
    vehicle_number = serializers.CharField(
        max_length=20,
        required=False,
        allow_blank=True
    )

    club_name = serializers.CharField(
        max_length=150,
        required=False,
        allow_blank=True
    )

    address = serializers.CharField()
    district = serializers.CharField(max_length=100)
    state = serializers.CharField(max_length=100)
    pincode = serializers.RegexField(regex=r'^\d{6}$')

    landmark = serializers.CharField(
        required=False,
        allow_blank=True
    )

    def validate_email(self, value):
        if User.objects.filter(email__iexact=value).exists():
            raise serializers.ValidationError("Email already registered.")
        return value

    def validate(self, data):
        if data.get('has_vehicle') and not data.get('vehicle_number', '').strip():
            raise serializers.ValidationError({
                'vehicle_number': 'Enter your vehicle number.'
            })

        if not data.get('has_vehicle'):
            data['vehicle_number'] = ''

        return data

    @transaction.atomic
    def create(self, validated_data):

        profile_fields = [
            'phone', 'aadhaar_number', 'has_vehicle',
            'vehicle_number', 'club_name', 'address',
            'district', 'state', 'pincode', 'landmark'
        ]

        profile_data = {
            field: validated_data.pop(field, '')
            for field in profile_fields
        }

        password = validated_data.pop('password')

        user = User.objects.create_user(
            **validated_data,
            password=password,
            role='VOLUNTEER'
        )

        VolunteerProfile.objects.create(
            user=user,
            **profile_data
        )

        return user
