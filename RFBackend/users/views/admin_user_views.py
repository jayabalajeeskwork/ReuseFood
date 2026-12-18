from django.shortcuts import get_object_or_404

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

        if user.role == 'ADMIN' and user.id != request.user.id:
            return Response(
                {"error": "You cannot modify another admin account."},
                status=status.HTTP_403_FORBIDDEN
            )

        if user.id == request.user.id and request.data.get('is_active') is False:
            return Response(
                {"error": "You cannot disable your own account."},
                status=status.HTTP_400_BAD_REQUEST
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

class AdminUserDeleteView(APIView):

    permission_classes = [IsAdmin]

    def delete(self, request, user_id):

        user = get_object_or_404(User, id=user_id)

        if user.role == 'ADMIN':
            return Response(
                {"error": "Admin accounts cannot be deleted here."},
                status=status.HTTP_403_FORBIDDEN
            )

        if user.id == request.user.id:
            return Response(
                {"error": "You cannot delete your own account."},
                status=status.HTTP_400_BAD_REQUEST
            )

        user.delete()

        return Response(
            {"message": "User deleted successfully."},
            status=status.HTTP_200_OK
        )