from rest_framework.views import APIView
from rest_framework.response import Response
from rest_framework.permissions import IsAuthenticated
from rest_framework import status

from users.models import VolunteerProfile, RestaurantProfile
from users.serializers.profile_serializers import (
    AdminProfileSerializer,
    VolunteerProfileSerializer,
    RestaurantProfileSerializer,
    ChangePasswordSerializer
)


class AdminProfileView(APIView):

    permission_classes = [IsAuthenticated]

    def get(self, request):

        if request.user.role != 'ADMIN':
            return Response(
                {"error": "Access denied."},
                status=status.HTTP_403_FORBIDDEN
            )

        serializer = AdminProfileSerializer(request.user)
        return Response(serializer.data)

    def patch(self, request):

        if request.user.role != 'ADMIN':
            return Response(
                {"error": "Access denied."},
                status=status.HTTP_403_FORBIDDEN
            )

        serializer = AdminProfileSerializer(
            request.user,
            data=request.data,
            partial=True
        )

        if serializer.is_valid():
            serializer.save()
            return Response(serializer.data)

        return Response(serializer.errors, status=status.HTTP_400_BAD_REQUEST)


class VolunteerProfileView(APIView):

    permission_classes = [IsAuthenticated]

    def get_profile(self, request):
        if request.user.role != 'VOLUNTEER':
            return None

        return VolunteerProfile.objects.filter(user=request.user).first()

    def get(self, request):

        profile = self.get_profile(request)

        if not profile:
            return Response(
                {"error": "Volunteer profile not found or access denied."},
                status=status.HTTP_404_NOT_FOUND
            )

        serializer = VolunteerProfileSerializer(profile)
        return Response(serializer.data)

    def patch(self, request):

        profile = self.get_profile(request)

        if not profile:
            return Response(
                {"error": "Volunteer profile not found or access denied."},
                status=status.HTTP_404_NOT_FOUND
            )

        serializer = VolunteerProfileSerializer(
            profile,
            data=request.data,
            partial=True
        )

        if serializer.is_valid():
            serializer.save()
            return Response(serializer.data)

        return Response(serializer.errors, status=status.HTTP_400_BAD_REQUEST)


class RestaurantProfileView(APIView):

    permission_classes = [IsAuthenticated]

    def get_profile(self, request):
        if request.user.role != 'RESTAURANT':
            return None

        return RestaurantProfile.objects.filter(user=request.user).first()

    def get(self, request):

        profile = self.get_profile(request)

        if not profile:
            return Response(
                {"error": "Restaurant profile not found or access denied."},
                status=status.HTTP_404_NOT_FOUND
            )

        serializer = RestaurantProfileSerializer(profile)
        return Response(serializer.data)

    def patch(self, request):

        profile = self.get_profile(request)

        if not profile:
            return Response(
                {"error": "Restaurant profile not found or access denied."},
                status=status.HTTP_404_NOT_FOUND
            )

        serializer = RestaurantProfileSerializer(
            profile,
            data=request.data,
            partial=True
        )

        if serializer.is_valid():
            serializer.save()
            return Response(serializer.data)

        return Response(serializer.errors, status=status.HTTP_400_BAD_REQUEST)


class ChangePasswordView(APIView):

    permission_classes = [IsAuthenticated]

    def post(self, request):

        serializer = ChangePasswordSerializer(data=request.data)

        if serializer.is_valid():

            user = request.user

            if not user.check_password(serializer.validated_data['old_password']):
                return Response(
                    {"error": "Current password is incorrect."},
                    status=status.HTTP_400_BAD_REQUEST
                )

            user.set_password(serializer.validated_data['new_password'])
            user.save()

            return Response(
                {"message": "Password changed successfully."},
                status=status.HTTP_200_OK
            )

        return Response(serializer.errors, status=status.HTTP_400_BAD_REQUEST)