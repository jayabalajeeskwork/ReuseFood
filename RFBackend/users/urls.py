from django.urls import path

from users.views.profile_views import (
    AdminProfileView,
    VolunteerProfileView,
    RestaurantProfileView,
    ChangePasswordView
)

from users.views.admin_user_views import (
    AdminUserListView,
    AdminUserDetailView,
    AdminUserDeleteView
)

urlpatterns = [

    # Profile APIs
    path('admin/profile/', AdminProfileView.as_view()),
    path('volunteer/profile/', VolunteerProfileView.as_view()),
    path('restaurant/profile/', RestaurantProfileView.as_view()),
    path('change-password/', ChangePasswordView.as_view()),

    # Admin user management APIs
    path('admin/manage/', AdminUserListView.as_view()),
    path('admin/manage/<int:user_id>/', AdminUserDetailView.as_view()),
    path('admin/manage/<int:user_id>/delete/', AdminUserDeleteView.as_view()),

]