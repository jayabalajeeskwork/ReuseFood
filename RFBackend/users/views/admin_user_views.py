
from django.shortcuts import get_object_or_404
from django.contrib.auth.password_validation import validate_password
from django.core.exceptions import ValidationError

from rest_framework.views import APIView
from rest_framework.response import Response
from rest_framework.permissions import IsAuthenticated
from rest_framework import status

from users.models import User
from users.serializers.admin_user_serializer import AdminUserSerializer


class IsAdmin(IsAuthenticated):

    def has_permission(self, request, view):
        return (
            super().has_permission(request, view)
            and request.user.role == 'ADMIN'
        )


class AdminUserListView(APIView):

    permission_classes = [IsAdmin]

    def get(self, request):
        users = User.objects.all().order_by('-date_joined')
        serializer = AdminUserSerializer(users, many=True)

        return Response({
            "count": users.count(),
            "users": serializer.data
        })


class AdminUserDetailView(APIView):

    permission_classes = [IsAdmin]

    def get(self, request, user_id):
        user = get_object_or_404(User, id=user_id)
        serializer = AdminUserSerializer(user)

        return Response(serializer.data)

    def patch(self, request, user_id):
        user = get_object_or_404(User, id=user_id)

        if user.role == 'ADMIN':
            return Response(
                {"error": "Admin accounts cannot be edited here."},
                status=status.HTTP_403_FORBIDDEN
            )

        serializer = AdminUserSerializer(
            user,
            data=request.data,
            partial=True
        )

        if serializer.is_valid():
            serializer.save()
            return Response(serializer.data)

        return Response(
            serializer.errors,
            status=status.HTTP_400_BAD_REQUEST
        )

    def post(self, request, user_id):
        user = get_object_or_404(User, id=user_id)

        if user.role == 'ADMIN':
            return Response(
                {"error": "Admin passwords cannot be changed here."},
                status=status.HTTP_403_FORBIDDEN
            )

        new_password = request.data.get('new_password')

        if not new_password:
            return Response(
                {"error": "New password is required."},
                status=status.HTTP_400_BAD_REQUEST
            )

        try:
            validate_password(new_password, user)
        except ValidationError as error:
            return Response(
                {"error": error.messages},
                status=status.HTTP_400_BAD_REQUEST
            )

        user.set_password(new_password)
        user.save()

        return Response(
            {"message": "User password changed successfully."},
            status=status.HTTP_200_OK
        )


class AdminUserDeleteView(APIView):

    permission_classes = [IsAdmin]

    def delete(self, request, user_id):
        user = get_object_or_404(User, id=user_id)

        if user.role == 'ADMIN':
            return Response(
                {"error": "Admin accounts cannot be deleted here."},
                status=status.HTTP_403_FORBIDDEN
            )

        user.delete()

        return Response(
            {"message": "User deleted successfully."},
            status=status.HTTP_200_OK
        )
