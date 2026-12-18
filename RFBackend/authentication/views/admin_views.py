
from rest_framework.views import APIView
from rest_framework.response import Response
from rest_framework import status
from rest_framework.permissions import IsAuthenticated

from users.models import User
from authentication.serializers.admin_serializer import AdminRegisterSerializer


class IsAdminUser(IsAuthenticated):

    def has_permission(self, request, view):
        return (
            super().has_permission(request, view)
            and request.user.role == 'ADMIN'
        )


class AdminRegisterView(APIView):

    permission_classes = [IsAdminUser]

    def post(self, request):

        serializer = AdminRegisterSerializer(data=request.data)

        if serializer.is_valid():
            user = serializer.save()

            return Response({
                'message': 'Admin registered successfully',
                'user': {
                    'id': user.id,
                    'full_name': user.full_name,
                    'email': user.email,
                    'role': user.role
                }
            }, status=status.HTTP_201_CREATED)

        return Response(
            serializer.errors,
            status=status.HTTP_400_BAD_REQUEST
        )
