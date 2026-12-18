
from django.urls import path

from authentication.views.admin_views import AdminRegisterView
from authentication.views.volunteer_views import VolunteerRegisterView
from authentication.views.restaurant_views import RestaurantRegisterView
from authentication.views.login_views import LoginView


urlpatterns = [

    path(
        'admin/register/',
        AdminRegisterView.as_view(),
        name='admin-register'
    ),

    path(
        'volunteer/register/',
        VolunteerRegisterView.as_view(),
        name='volunteer-register'
    ),

    path(
        'restaurant/register/',
        RestaurantRegisterView.as_view(),
        name='restaurant-register'
    ),

    path(
        'login/',
        LoginView.as_view(),
        name='login'
    ),

]
