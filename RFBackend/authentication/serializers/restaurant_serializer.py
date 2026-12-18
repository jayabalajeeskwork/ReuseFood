
from rest_framework import serializers
from django.db import transaction
from users.models import User, RestaurantProfile


class RestaurantRegisterSerializer(serializers.Serializer):

    full_name = serializers.CharField(max_length=150)
    owner_name = serializers.CharField(max_length=150)
    email = serializers.EmailField()

    phone = serializers.CharField(max_length=15)
    owner_mobile = serializers.CharField(max_length=15)

    password = serializers.CharField(
        min_length=8,
        write_only=True
    )

    founded_on = serializers.DateField()
    fssai_number = serializers.CharField(max_length=50)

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

    @transaction.atomic
    def create(self, validated_data):

        profile_fields = [
            'owner_name', 'phone', 'owner_mobile',
            'founded_on', 'fssai_number', 'address',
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
            role='RESTAURANT'
        )

        RestaurantProfile.objects.create(
            user=user,
            **profile_data
        )

        return user
