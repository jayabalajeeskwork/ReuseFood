from django.urls import path

from orders.views import (
    AdminDashboardStatsView,
    AdminRecentOrdersView,
    RestaurantCreateOrderView,
    RestaurantMyOrdersView,
    RestaurantUpdateOrderView,
    RestaurantDeleteOrderView,
    VolunteerDropOrderView,
    VolunteerAvailableOrdersView,
    VolunteerAcceptOrderView,
    VolunteerMyOrdersView,
    VolunteerCompleteOrderView,
    VolunteerNotPickedUpOrderView,
    AdminFoodDonationsView,
    AdminReportsView,
)



urlpatterns = [
    # Restaurant
    
    path(
    "admin/dashboard-stats/",
    AdminDashboardStatsView.as_view(),
    name="admin-dashboard-stats",
),
    path(
        "restaurant/create/",
        RestaurantCreateOrderView.as_view(),
        name="restaurant-create-order",
    ),
    path(
        "restaurant/my-orders/",
        RestaurantMyOrdersView.as_view(),
        name="restaurant-my-orders",
    ),
    path(
        "restaurant/<int:order_id>/update/",
        RestaurantUpdateOrderView.as_view(),
        name="restaurant-update-order",
    ),
    path(
        "restaurant/<int:order_id>/delete/",
        RestaurantDeleteOrderView.as_view(),
        name="restaurant-delete-order",
    ),

    # Volunteer
    path(
        "volunteer/available/",
        VolunteerAvailableOrdersView.as_view(),
        name="volunteer-available-orders",
    ),
    path(
        "volunteer/<int:order_id>/accept/",
        VolunteerAcceptOrderView.as_view(),
        name="volunteer-accept-order",
    ),
    path(
        "volunteer/my-orders/",
        VolunteerMyOrdersView.as_view(),
        name="volunteer-my-orders",
    ),
    path(
        "volunteer/<int:order_id>/drop/",
        VolunteerDropOrderView.as_view(),
        name="volunteer-drop-order",
    ),
    path(
        "volunteer/<int:order_id>/complete/",
        VolunteerCompleteOrderView.as_view(),
        name="volunteer-complete-order",
    ),
    path(
        "volunteer/<int:order_id>/not-picked-up/",
        VolunteerNotPickedUpOrderView.as_view(),
        name="volunteer-not-picked-up-order",
    ),
    path(
    "admin/recent-orders/",
    AdminRecentOrdersView.as_view(),
    name="admin-recent-orders",
),
path(
    "admin/donations/",
    AdminFoodDonationsView.as_view(),
    name="admin-food-donations",
),
path(
    "admin/dashboard-stats/",
    AdminDashboardStatsView.as_view(),
    name="admin-dashboard-stats",
),
path(
    "admin/reports/",
    AdminReportsView.as_view(),
    name="admin-reports",
),
path(
    "admin/reports/",
    AdminReportsView.as_view(),
    name="admin-reports"
),
]