
from rest_framework import serializers
from users.models import User


class AdminRegisterSerializer(serializers.ModelSerializer):

    password = serializers.CharField(
        write_only=True,
        min_length=8
    )

    class Meta:
        model = User
        fields = ['full_name', 'email', 'password']

    def create(self, validated_data):
        return User.objects.create_user(
            **validated_data,
            role='ADMIN'
        )
