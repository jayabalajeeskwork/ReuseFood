
from rest_framework import serializers
from users.models import User, VolunteerProfile, RestaurantProfile


class AdminProfileSerializer(serializers.ModelSerializer):

    class Meta:
        model = User
        fields = [
            'id', 'full_name', 'email', 'role', 'date_joined'
        ]
        read_only_fields = ['id', 'role', 'date_joined']

    def validate_email(self, value):
        user = self.instance

        if User.objects.exclude(id=user.id).filter(email=value).exists():
            raise serializers.ValidationError("Email already exists.")

        return value


class VolunteerProfileSerializer(serializers.ModelSerializer):

    full_name = serializers.CharField(source='user.full_name')
    email = serializers.EmailField(source='user.email')
    aadhaar_number = serializers.CharField(read_only=True)

    class Meta:
        model = VolunteerProfile
        fields = [
            'full_name',
            'email',
            'phone',
            'aadhaar_number',
            'has_vehicle',
            'vehicle_number',
            'club_name',
            'address',
            'district',
            'state',
            'pincode',
            'landmark',
        ]

        read_only_fields = ['aadhaar_number']

    def validate_email(self, value):
        user = self.instance.user

        if User.objects.exclude(id=user.id).filter(email=value).exists():
            raise serializers.ValidationError("Email already exists.")

        return value

    def update(self, instance, validated_data):
        user_data = validated_data.pop('user', {})

        for field, value in user_data.items():
            setattr(instance.user, field, value)

        instance.user.save()

        for field, value in validated_data.items():
            setattr(instance, field, value)

        instance.save()
        return instance


class RestaurantProfileSerializer(serializers.ModelSerializer):

    full_name = serializers.CharField(source='user.full_name')
    email = serializers.EmailField(source='user.email')

    class Meta:
        model = RestaurantProfile
        fields = [
            'full_name',
            'email',
            'owner_name',
            'phone',
            'owner_mobile',
            'founded_on',
            'fssai_number',
            'address',
            'district',
            'state',
            'pincode',
            'landmark',
        ]

    def validate_email(self, value):
        user = self.instance.user

        if User.objects.exclude(id=user.id).filter(email=value).exists():
            raise serializers.ValidationError("Email already exists.")

        return value

    def update(self, instance, validated_data):
        user_data = validated_data.pop('user', {})

        for field, value in user_data.items():
            setattr(instance.user, field, value)

        instance.user.save()

        for field, value in validated_data.items():
            setattr(instance, field, value)

        instance.save()
        return instance


class ChangePasswordSerializer(serializers.Serializer):

    old_password = serializers.CharField(write_only=True)
    new_password = serializers.CharField(
        write_only=True,
        min_length=8
    )
    confirm_password = serializers.CharField(write_only=True)

    def validate(self, data):

        if data['new_password'] != data['confirm_password']:
            raise serializers.ValidationError({
                "confirm_password": "Passwords do not match."
            })

        return data
