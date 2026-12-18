
from rest_framework import serializers
from users.models import User, VolunteerProfile, RestaurantProfile


class AdminUserSerializer(serializers.ModelSerializer):

    phone = serializers.SerializerMethodField()
    owner_name = serializers.SerializerMethodField()
    owner_mobile = serializers.SerializerMethodField()
    founded_on = serializers.SerializerMethodField()
    fssai_number = serializers.SerializerMethodField()

    address = serializers.SerializerMethodField()
    district = serializers.SerializerMethodField()
    state = serializers.SerializerMethodField()
    pincode = serializers.SerializerMethodField()
    landmark = serializers.SerializerMethodField()

    has_vehicle = serializers.SerializerMethodField()
    vehicle_number = serializers.SerializerMethodField()
    club_name = serializers.SerializerMethodField()

    class Meta:
        model = User
        fields = [
            "id",
            "full_name",
            "email",
            "role",
            "is_active",
            "date_joined",
            "phone",
            "owner_name",
            "owner_mobile",
            "founded_on",
            "fssai_number",
            "address",
            "district",
            "state",
            "pincode",
            "landmark",
            "has_vehicle",
            "vehicle_number",
            "club_name",
        ]

        read_only_fields = ["id", "role", "date_joined"]

    def get_volunteer(self, obj):
        return VolunteerProfile.objects.filter(user=obj).first()

    def get_restaurant(self, obj):
        return RestaurantProfile.objects.filter(user=obj).first()

    def get_phone(self, obj):
        volunteer = self.get_volunteer(obj)
        restaurant = self.get_restaurant(obj)

        if volunteer:
            return volunteer.phone
        if restaurant:
            return restaurant.phone
        return ""

    def get_owner_name(self, obj):
        profile = self.get_restaurant(obj)
        return profile.owner_name if profile else ""

    def get_owner_mobile(self, obj):
        profile = self.get_restaurant(obj)
        return profile.owner_mobile if profile else ""

    def get_founded_on(self, obj):
        profile = self.get_restaurant(obj)
        return profile.founded_on.isoformat() if profile and profile.founded_on else None

    def get_fssai_number(self, obj):
        profile = self.get_restaurant(obj)
        return profile.fssai_number if profile else ""

    def get_address(self, obj):
        volunteer = self.get_volunteer(obj)
        restaurant = self.get_restaurant(obj)
        profile = volunteer or restaurant
        return profile.address if profile else ""

    def get_district(self, obj):
        volunteer = self.get_volunteer(obj)
        restaurant = self.get_restaurant(obj)
        profile = volunteer or restaurant
        return profile.district if profile else ""

    def get_state(self, obj):
        volunteer = self.get_volunteer(obj)
        restaurant = self.get_restaurant(obj)
        profile = volunteer or restaurant
        return profile.state if profile else ""

    def get_pincode(self, obj):
        volunteer = self.get_volunteer(obj)
        restaurant = self.get_restaurant(obj)
        profile = volunteer or restaurant
        return profile.pincode if profile else ""

    def get_landmark(self, obj):
        volunteer = self.get_volunteer(obj)
        restaurant = self.get_restaurant(obj)
        profile = volunteer or restaurant
        return profile.landmark if profile else ""

    def get_has_vehicle(self, obj):
        profile = self.get_volunteer(obj)
        return profile.has_vehicle if profile else False

    def get_vehicle_number(self, obj):
        profile = self.get_volunteer(obj)
        return profile.vehicle_number if profile else ""

    def get_club_name(self, obj):
        profile = self.get_volunteer(obj)
        return profile.club_name if profile else ""

    def update(self, instance, validated_data):

        for field in ["full_name", "email", "is_active"]:
            if field in validated_data:
                setattr(instance, field, validated_data[field])

        instance.save()

        if instance.role == "VOLUNTEER":
            profile = self.get_volunteer(instance)

        elif instance.role == "RESTAURANT":
            profile = self.get_restaurant(instance)

        else:
            return instance

        if profile:
            profile_fields = [
                "phone",
                "address",
                "district",
                "state",
                "pincode",
                "landmark",
                "has_vehicle",
                "vehicle_number",
                "club_name",
                "owner_name",
                "owner_mobile",
                "founded_on",
                "fssai_number",
            ]

            for field in profile_fields:
                if field in self.initial_data:
                    setattr(profile, field, self.initial_data[field])

            profile.save()

        return instance
