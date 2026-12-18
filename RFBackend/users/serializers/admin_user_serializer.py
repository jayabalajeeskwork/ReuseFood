from rest_framework import serializers
from users.models import User, VolunteerProfile, RestaurantProfile

class AdminUserSerializer(serializers.ModelSerializer):

    phone = serializers.SerializerMethodField()
    district = serializers.SerializerMethodField()

    class Meta:
        model = User
        fields = [
            'id',
            'full_name',
            'email',
            'role',
            'is_active',
            'date_joined',
            'phone',
            'district'
        ]
        read_only_fields = ['id', 'date_joined']

    def get_phone(self, obj):

        if obj.role == 'VOLUNTEER':
            profile = VolunteerProfile.objects.filter(user=obj).first()
            return profile.phone if profile else None

        if obj.role == 'RESTAURANT':
            profile = RestaurantProfile.objects.filter(user=obj).first()
            return profile.phone if profile else None

        return None

    def get_district(self, obj):

        if obj.role == 'VOLUNTEER':
            profile = VolunteerProfile.objects.filter(user=obj).first()
            return profile.district if profile else None

        if obj.role == 'RESTAURANT':
            profile = RestaurantProfile.objects.filter(user=obj).first()
            return profile.district if profile else None

        return None