
from datetime import timedelta
from datetime import date
from django.db import transaction
from django.utils import timezone
from django.db.models import Count
from django.db.models import Q
from django.db.models.functions import TruncMonth
from rest_framework.views import APIView
from rest_framework.permissions import IsAuthenticated
from rest_framework.response import Response
from rest_framework import status
from rest_framework.permissions import IsAuthenticated
from orders.models import (
    FoodOrder,
    FoodOrderItem,
    FoodOrderContact,
    RestaurantOrderCounter,
    PickupAttempt,
)
from django.db.models import Count, Q
from django.utils import timezone
from orders.models import FoodOrder, PickupAttempt
from users.models import RestaurantProfile, VolunteerProfile


VALID_UNITS = [
    "Plates",
    "Pieces",
    "Packets",
    "Kg",
    "Litres",
    "Boxes",
    "Other",
]


# --------------------------------------------------
# COMMON FUNCTIONS
# --------------------------------------------------

def validate_order_data(data, profile):
    items = data.get("items", [])
    person2 = data.get("person2", {})
    person3 = data.get("person3", {})

    if not isinstance(items, list) or not items:
        return None, "Add at least one food item."

    for item in items:
        if not isinstance(item, dict):
            return None, "Invalid food item."

        try:
            quantity = float(item.get("quantity", 0))
        except (TypeError, ValueError):
            quantity = 0

        food_name = str(item.get("food_name", "")).strip()

        if (
            not food_name
            or quantity <= 0
            or item.get("unit") not in VALID_UNITS
        ):
            return None, "Check every food item's name, quantity and unit."

    try:
        expiry_hours = int(data.get("expiry_hours"))
    except (TypeError, ValueError):
        return None, "Expiry must be between 1 and 4 hours."

    if expiry_hours not in [1, 2, 3, 4]:
        return None, "Expiry must be between 1 and 4 hours."

    if not isinstance(person2, dict) or not isinstance(person3, dict):
        return None, "Enter both additional responsible persons."

    if not all([
        str(person2.get("name", "")).strip(),
        str(person2.get("mobile", "")).strip(),
        str(person3.get("name", "")).strip(),
        str(person3.get("mobile", "")).strip(),
    ]):
        return None, "Enter both additional responsible persons."

    if not profile.owner_name or not profile.owner_mobile:
        return None, "Complete the owner name and mobile in your profile."

    same_address = data.get("same_address", True)

    if same_address:
        pickup = {
            "address": profile.address,
            "district": profile.district,
            "state": profile.state,
            "pincode": profile.pincode,
            "landmark": profile.landmark or "",
        }
    else:
        pickup = data.get("pickup", {})

    required_fields = ["address", "district", "state", "pincode"]

    if not isinstance(pickup, dict) or any(
        not str(pickup.get(field, "")).strip()
        for field in required_fields
    ):
        return None, "Complete all required pickup address fields."

    pincode = str(pickup.get("pincode", "")).strip()

    if not pincode.isdigit() or len(pincode) != 6:
        return None, "Enter a valid 6-digit pickup pincode."

    return {
        "items": items,
        "expiry_hours": expiry_hours,
        "pickup": pickup,
        "person2": person2,
        "person3": person3,
    }, None


def save_order_items_and_contacts(order, validated, profile):
    order.items.all().delete()
    order.contacts.all().delete()

    for item in validated["items"]:
        FoodOrderItem.objects.create(
            order=order,
            food_name=item["food_name"].strip(),
            quantity=item["quantity"],
            unit=item["unit"],
        )

    contacts = [
        {
            "person_number": 1,
            "name": profile.owner_name,
            "mobile": profile.owner_mobile,
        },
        {
            "person_number": 2,
            "name": validated["person2"]["name"].strip(),
            "mobile": validated["person2"]["mobile"].strip(),
        },
        {
            "person_number": 3,
            "name": validated["person3"]["name"].strip(),
            "mobile": validated["person3"]["mobile"].strip(),
        },
    ]

    for contact in contacts:
        FoodOrderContact.objects.create(
            order=order,
            **contact,
        )


def get_order_items(order):
    return [
        {
            "id": item.id,
            "food_name": item.food_name,
            "quantity": str(item.quantity),
            "unit": item.unit,
        }
        for item in order.items.all()
    ]


def get_order_contacts(order):
    return [
        {
            "person_number": contact.person_number,
            "name": contact.name,
            "mobile": contact.mobile,
        }
        for contact in order.contacts.all()
    ]


def get_volunteer_mobile(user):
    if not user:
        return None

    profile = VolunteerProfile.objects.filter(user=user).first()

    return profile.phone if profile else None


# --------------------------------------------------
# RESTAURANT: CREATE FOOD ORDER
# --------------------------------------------------

class RestaurantCreateOrderView(APIView):

    permission_classes = [IsAuthenticated]

    def post(self, request):

        if request.user.role != "RESTAURANT":
            return Response(
                {"error": "Only restaurants can create food orders."},
                status=status.HTTP_403_FORBIDDEN,
            )

        try:
            profile = RestaurantProfile.objects.get(user=request.user)
        except RestaurantProfile.DoesNotExist:
            return Response(
                {"error": "Restaurant profile not found."},
                status=status.HTTP_400_BAD_REQUEST,
            )

        validated, error = validate_order_data(request.data, profile)

        if error:
            return Response(
                {"error": error},
                status=status.HTTP_400_BAD_REQUEST,
            )

        try:
            with transaction.atomic():

                now = timezone.now()
                year_month = now.strftime("%Y%m")

                counter, created = (
                    RestaurantOrderCounter.objects
                    .select_for_update()
                    .get_or_create(
                        restaurant=request.user,
                        year_month=year_month,
                    )
                )

                counter.last_sequence += 1
                counter.save(update_fields=["last_sequence"])

                order_code = (
                    f"RF-R{request.user.id:03d}-"
                    f"{year_month}-{counter.last_sequence:04d}"
                )

                pickup = validated["pickup"]

                order = FoodOrder.objects.create(
                    restaurant=request.user,
                    order_code=order_code,
                    expiry_hours=validated["expiry_hours"],
                    expires_at=now + timedelta(
                        hours=validated["expiry_hours"]
                    ),
                    pickup_address=pickup["address"],
                    pickup_district=pickup["district"],
                    pickup_state=pickup["state"],
                    pickup_pincode=pickup["pincode"],
                    pickup_landmark=pickup.get("landmark", ""),
                )

                save_order_items_and_contacts(
                    order,
                    validated,
                    profile,
                )

            return Response(
                {
                    "message": "Food order created successfully.",
                    "order_code": order.order_code,
                    "status": order.status,
                    "expiry_hours": order.expiry_hours,
                    "expires_at": order.expires_at,
                },
                status=status.HTTP_201_CREATED,
            )

        except Exception:
            return Response(
                {"error": "Unable to create food order. Please try again."},
                status=status.HTTP_500_INTERNAL_SERVER_ERROR,
            )


# --------------------------------------------------
# RESTAURANT: MY FOOD ORDERS
# --------------------------------------------------

class RestaurantMyOrdersView(APIView):

    permission_classes = [IsAuthenticated]

    def get(self, request):

        if request.user.role != "RESTAURANT":
            return Response(
                {"error": "Only restaurants can view their orders."},
                status=status.HTTP_403_FORBIDDEN,
            )

        now = timezone.now()

        # Expire only unaccepted ACTIVE orders.
        FoodOrder.objects.filter(
            restaurant=request.user,
            status=FoodOrder.Status.ACTIVE,
            expires_at__lte=now,
        ).update(status=FoodOrder.Status.EXPIRED)

        orders = (
            FoodOrder.objects
            .filter(restaurant=request.user)
            .select_related("accepted_by")
            .prefetch_related(
                "items",
                "contacts",
                "pickup_attempts__volunteer",
            )
            .order_by("-created_at")
        )

        order_list = []

        for order in orders:

            # Repair old NOT_PICKED_UP records that still
            # contain a volunteer assignment.
            # Repair old NOT_PICKED_UP orders.
            if order.status == FoodOrder.Status.NOT_PICKED_UP:

                order.accepted_by = None
                order.accepted_at = None

                if order.expires_at > now:
                    # Original expiry time is still available.
                    # Make the same order available again.
                    order.status = FoodOrder.Status.ACTIVE

                order.save(update_fields=[
                    "accepted_by",
                    "accepted_at",
                    "status",
    ])

            volunteer_name = None
            volunteer_mobile = None

            if order.accepted_by:
                volunteer_name = order.accepted_by.full_name
                volunteer_mobile = get_volunteer_mobile(
                    order.accepted_by
                )

            pickup_history = []

            for attempt in order.pickup_attempts.all():
                pickup_history.append({
                    "volunteer_name": (
                        attempt.volunteer.full_name
                        if attempt.volunteer
                        else "Volunteer account unavailable"
                    ),
                    "result": attempt.result,
                    "attempted_at": attempt.attempted_at,
                })

            order_list.append({
                "id": order.id,
                "order_code": order.order_code,
                "status": order.status,
                "expiry_hours": order.expiry_hours,
                "created_at": order.created_at,
                "expires_at": order.expires_at,

                "pickup_address": order.pickup_address,
                "pickup_district": order.pickup_district,
                "pickup_state": order.pickup_state,
                "pickup_pincode": order.pickup_pincode,
                "pickup_landmark": order.pickup_landmark,

                "items": get_order_items(order),
                "contacts": get_order_contacts(order),

                "volunteer": {
                    "name": volunteer_name,
                    "mobile": volunteer_mobile,
                },

                "pickup_history": pickup_history,
            })

        return Response({
            "count": len(order_list),
            "orders": order_list,
        })


# --------------------------------------------------
# RESTAURANT: UPDATE FOOD ORDER
# --------------------------------------------------

class RestaurantUpdateOrderView(APIView):

    permission_classes = [IsAuthenticated]

    def put(self, request, order_id):

        if request.user.role != "RESTAURANT":
            return Response(
                {"error": "Only restaurants can edit food orders."},
                status=status.HTTP_403_FORBIDDEN,
            )

        try:
            profile = RestaurantProfile.objects.get(user=request.user)
        except RestaurantProfile.DoesNotExist:
            return Response(
                {"error": "Restaurant profile not found."},
                status=status.HTTP_400_BAD_REQUEST,
            )

        validated, error = validate_order_data(request.data, profile)

        if error:
            return Response(
                {"error": error},
                status=status.HTTP_400_BAD_REQUEST,
            )

        try:
            with transaction.atomic():

                order = (
                    FoodOrder.objects
                    .select_for_update()
                    .filter(
                        id=order_id,
                        restaurant=request.user,
                    )
                    .first()
                )

                if not order:
                    return Response(
                        {"error": "Food order not found."},
                        status=status.HTTP_404_NOT_FOUND,
                    )

                now = timezone.now()

                if (
                    order.status == FoodOrder.Status.ACTIVE
                    and order.expires_at <= now
                ):
                    order.status = FoodOrder.Status.EXPIRED
                    order.save(update_fields=["status"])

                if order.status != FoodOrder.Status.ACTIVE:
                    return Response(
                        {
                            "error": (
                                "This order cannot be edited because it "
                                "is no longer active."
                            )
                        },
                        status=status.HTTP_400_BAD_REQUEST,
                    )

                pickup = validated["pickup"]

                order.expiry_hours = validated["expiry_hours"]
                order.expires_at = now + timedelta(
                    hours=validated["expiry_hours"]
                )

                order.pickup_address = pickup["address"]
                order.pickup_district = pickup["district"]
                order.pickup_state = pickup["state"]
                order.pickup_pincode = pickup["pincode"]
                order.pickup_landmark = pickup.get("landmark", "")

                order.save()

                save_order_items_and_contacts(
                    order,
                    validated,
                    profile,
                )

            return Response({
                "message": "Food order updated successfully.",
                "order_code": order.order_code,
                "status": order.status,
                "expires_at": order.expires_at,
            })

        except Exception:
            return Response(
                {"error": "Unable to update food order. Please try again."},
                status=status.HTTP_500_INTERNAL_SERVER_ERROR,
            )


# --------------------------------------------------
# RESTAURANT: DELETE FOOD ORDER
# --------------------------------------------------

class RestaurantDeleteOrderView(APIView):

    permission_classes = [IsAuthenticated]

    def delete(self, request, order_id):

        if request.user.role != "RESTAURANT":
            return Response(
                {"error": "Only restaurants can delete food orders."},
                status=status.HTTP_403_FORBIDDEN,
            )

        with transaction.atomic():

            order = (
                FoodOrder.objects
                .select_for_update()
                .filter(
                    id=order_id,
                    restaurant=request.user,
                )
                .first()
            )

            if not order:
                return Response(
                    {"error": "Food order not found."},
                    status=status.HTTP_404_NOT_FOUND,
                )

            now = timezone.now()

            if (
                order.status == FoodOrder.Status.ACTIVE
                and order.expires_at <= now
            ):
                order.status = FoodOrder.Status.EXPIRED
                order.save(update_fields=["status"])

            if order.status != FoodOrder.Status.ACTIVE:
                return Response(
                    {
                        "error": (
                            "This order cannot be deleted because "
                            "it is no longer active."
                        )
                    },
                    status=status.HTTP_400_BAD_REQUEST,
                )

            order.delete()

        return Response({
            "message": "Food order deleted successfully."
        })


# --------------------------------------------------
# VOLUNTEER: DROP ACCEPTED ORDER
# --------------------------------------------------

class VolunteerDropOrderView(APIView):

    permission_classes = [IsAuthenticated]

    def post(self, request, order_id):

        if request.user.role != "VOLUNTEER":
            return Response(
                {"error": "Only volunteers can drop accepted orders."},
                status=status.HTTP_403_FORBIDDEN,
            )

        with transaction.atomic():

            order = (
                FoodOrder.objects
                .select_for_update()
                .filter(id=order_id)
                .first()
            )

            if not order:
                return Response(
                    {"error": "Food order not found."},
                    status=status.HTTP_404_NOT_FOUND,
                )

            if (
                order.status != FoodOrder.Status.IN_PROCESS
                or order.accepted_by_id != request.user.id
            ):
                return Response(
                    {"error": "This order is not assigned to you."},
                    status=status.HTTP_400_BAD_REQUEST,
                )

            now = timezone.now()

            order.status = (
                FoodOrder.Status.EXPIRED
                if order.expires_at <= now
                else FoodOrder.Status.ACTIVE
            )

            order.accepted_by = None
            order.accepted_at = None

            order.save(update_fields=[
                "status",
                "accepted_by",
                "accepted_at",
            ])

        return Response({
            "message": (
                "Order expired because its expiry time passed."
                if order.status == FoodOrder.Status.EXPIRED
                else "Order successfully released and is available again."
            ),
            "order_code": order.order_code,
            "status": order.status,
        })


# --------------------------------------------------
# VOLUNTEER: AVAILABLE ORDERS
# --------------------------------------------------

class VolunteerAvailableOrdersView(APIView):

    permission_classes = [IsAuthenticated]

    def get(self, request):

        if request.user.role != "VOLUNTEER":
            return Response(
                {"error": "Only volunteers can view available orders."},
                status=status.HTTP_403_FORBIDDEN,
            )

        now = timezone.now()

        FoodOrder.objects.filter(
            status=FoodOrder.Status.ACTIVE,
            expires_at__lte=now,
        ).update(status=FoodOrder.Status.EXPIRED)

        orders = (
            FoodOrder.objects
            .filter(
                status=FoodOrder.Status.ACTIVE,
                expires_at__gt=now,
            )
            .select_related("restaurant")
            .prefetch_related("items")
            .order_by("expires_at")
        )

        order_list = []

        for order in orders:
            order_list.append({
                "id": order.id,
                "order_code": order.order_code,
                "restaurant_name": order.restaurant.full_name,
                "items": get_order_items(order),

                "pickup_address": order.pickup_address,
                "pickup_district": order.pickup_district,
                "pickup_state": order.pickup_state,
                "pickup_pincode": order.pickup_pincode,
                "pickup_landmark": order.pickup_landmark,

                "created_at": order.created_at,
                "expires_at": order.expires_at,
                "expiry_hours": order.expiry_hours,
            })

        return Response({
            "count": len(order_list),
            "orders": order_list,
        })


# --------------------------------------------------
# VOLUNTEER: ACCEPT ORDER
# --------------------------------------------------

class VolunteerAcceptOrderView(APIView):

    permission_classes = [IsAuthenticated]

    def post(self, request, order_id):

        if request.user.role != "VOLUNTEER":
            return Response(
                {"error": "Only volunteers can accept food orders."},
                status=status.HTTP_403_FORBIDDEN,
            )

        with transaction.atomic():

            order = (
                FoodOrder.objects
                .select_for_update()
                .filter(id=order_id)
                .first()
            )

            if not order:
                return Response(
                    {"error": "Food order not found."},
                    status=status.HTTP_404_NOT_FOUND,
                )

            now = timezone.now()

            if (
                order.status == FoodOrder.Status.ACTIVE
                and order.expires_at <= now
            ):
                order.status = FoodOrder.Status.EXPIRED
                order.save(update_fields=["status"])

                return Response(
                    {"error": "This food order has expired."},
                    status=status.HTTP_400_BAD_REQUEST,
                )

            if order.status != FoodOrder.Status.ACTIVE:
                return Response(
                    {
                        "error": (
                            "This order is no longer available. "
                            "Another volunteer may have accepted it."
                        )
                    },
                    status=status.HTTP_409_CONFLICT,
                )

            order.status = FoodOrder.Status.IN_PROCESS
            order.accepted_by = request.user
            order.accepted_at = now

            order.save(update_fields=[
                "status",
                "accepted_by",
                "accepted_at",
            ])

        return Response({
            "message": "Food order accepted successfully.",
            "order_code": order.order_code,
            "status": order.status,
        })


# --------------------------------------------------
# VOLUNTEER: MY ACCEPTED ORDERS
# --------------------------------------------------

class VolunteerMyOrdersView(APIView):

    permission_classes = [IsAuthenticated]

    def get(self, request):

        if request.user.role != "VOLUNTEER":
            return Response(
                {"error": "Only volunteers can view their accepted orders."},
                status=status.HTTP_403_FORBIDDEN,
            )

        # Do not automatically expire or release accepted orders here.
        # The assigned volunteer must report the pickup outcome.

        orders = (
            FoodOrder.objects
            .filter(
                accepted_by=request.user,
                status=FoodOrder.Status.IN_PROCESS,
            )
            .select_related("restaurant")
            .prefetch_related("items", "contacts")
            .order_by("-accepted_at")
        )

        order_list = []

        for order in orders:
            order_list.append({
                "id": order.id,
                "order_code": order.order_code,
                "status": order.status,
                "restaurant_name": order.restaurant.full_name,

                "items": get_order_items(order),

                "pickup_address": order.pickup_address,
                "pickup_district": order.pickup_district,
                "pickup_state": order.pickup_state,
                "pickup_pincode": order.pickup_pincode,
                "pickup_landmark": order.pickup_landmark,

                "created_at": order.created_at,
                "accepted_at": order.accepted_at,
                "expires_at": order.expires_at,

                "contacts": get_order_contacts(order),
            })

        return Response({
            "count": len(order_list),
            "orders": order_list,
        })


# --------------------------------------------------
# VOLUNTEER: MARK PICKUP COMPLETED
# --------------------------------------------------

class VolunteerCompleteOrderView(APIView):

    permission_classes = [IsAuthenticated]

    def post(self, request, order_id):

        if request.user.role != "VOLUNTEER":
            return Response(
                {"error": "Only volunteers can complete pickups."},
                status=status.HTTP_403_FORBIDDEN,
            )

        with transaction.atomic():

            try:
                order = (
                    FoodOrder.objects
                    .select_for_update()
                    .get(id=order_id)
                )
            except FoodOrder.DoesNotExist:
                return Response(
                    {"error": "Food order not found."},
                    status=status.HTTP_404_NOT_FOUND,
                )

            if (
                order.accepted_by_id != request.user.id
                or order.status != FoodOrder.Status.IN_PROCESS
            ):
                return Response(
                    {"error": "You are not assigned to this active order."},
                    status=status.HTTP_400_BAD_REQUEST,
                )

            now = timezone.now()

            PickupAttempt.objects.create(
                order=order,
                volunteer=request.user,
                result="COMPLETED",
            )

            order.status = FoodOrder.Status.COMPLETED
            order.completed_at = now

            order.save(update_fields=[
                "status",
                "completed_at",
            ])

        return Response({
            "message": "Food pickup completed successfully.",
            "order_code": order.order_code,
            "order_status": order.status,
        })


# --------------------------------------------------
# VOLUNTEER: MARK PICKUP UNSUCCESSFUL
# --------------------------------------------------

class VolunteerNotPickedUpOrderView(APIView):

    permission_classes = [IsAuthenticated]

    def post(self, request, order_id):

        if request.user.role != "VOLUNTEER":
            return Response(
                {"error": "Only volunteers can update pickup status."},
                status=status.HTTP_403_FORBIDDEN,
            )

        with transaction.atomic():

            try:
                order = (
                    FoodOrder.objects
                    .select_for_update()
                    .get(id=order_id)
                )
            except FoodOrder.DoesNotExist:
                return Response(
                    {"error": "Food order not found."},
                    status=status.HTTP_404_NOT_FOUND,
                )

            if (
                order.accepted_by_id != request.user.id
                or order.status != FoodOrder.Status.IN_PROCESS
            ):
                return Response(
                    {"error": "You are not assigned to this active order."},
                    status=status.HTTP_400_BAD_REQUEST,
                )

            now = timezone.now()

            # Record the unsuccessful attempt before releasing the order.
            PickupAttempt.objects.create(
                order=order,
                volunteer=request.user,
                result="NOT_PICKED_UP",
            )

            # Always remove the previous volunteer assignment.
            order.accepted_by = None
            order.accepted_at = None

            if order.expires_at > now:

                # Reuse this SAME order.
                # Do not change expires_at or expiry_hours.
                order.status = FoodOrder.Status.ACTIVE

                message = (
                    "Pickup unsuccessful. The order is available "
                    "again for other volunteers until its original "
                    "expiry time."
                )

            else:

                # The original expiry has passed.
                order.status = FoodOrder.Status.NOT_PICKED_UP

                message = (
                    "Pickup unsuccessful. The original expiry time "
                    "has passed. The order is no longer available."
                )

            order.save(update_fields=[
                "status",
                "accepted_by",
                "accepted_at",
            ])

        return Response({
            "message": message,
            "order_code": order.order_code,
            "order_status": order.status,
            "expires_at": order.expires_at,
        })

# --------------------------------------------------
# ADMIN: DASHBOARD STATISTICS
# --------------------------------------------------

class AdminDashboardStatsView(APIView):

    permission_classes = [IsAuthenticated]

    def get(self, request):

        if request.user.role != "ADMIN":
            return Response(
                {"error": "Only administrators can view dashboard statistics."},
                status=status.HTTP_403_FORBIDDEN,
            )

        total_orders = FoodOrder.objects.count()

        active_orders = FoodOrder.objects.filter(
            status=FoodOrder.Status.ACTIVE
        ).count()

        in_process_orders = FoodOrder.objects.filter(
            status=FoodOrder.Status.IN_PROCESS
        ).count()

        completed_orders = FoodOrder.objects.filter(
            status=FoodOrder.Status.COMPLETED
        ).count()

        not_picked_up_orders = FoodOrder.objects.filter(
            status=FoodOrder.Status.NOT_PICKED_UP
        ).count()

        expired_orders = FoodOrder.objects.filter(
            status=FoodOrder.Status.EXPIRED
        ).count()

        return Response({
            "total_orders": total_orders,
            "active_orders": active_orders,
            "in_process_orders": in_process_orders,
            "completed_orders": completed_orders,
            "not_picked_up_orders": not_picked_up_orders,
            "expired_orders": expired_orders,
        })
class AdminDashboardStatsView(APIView):
    permission_classes = [IsAuthenticated]

    def get(self, request):
        if request.user.role != "ADMIN":
            return Response(
                {"error": "Only administrators can view dashboard statistics."},
                status=status.HTTP_403_FORBIDDEN,
            )

        now = timezone.now()

        # Mark overdue, unaccepted orders as expired.
        FoodOrder.objects.filter(
            status=FoodOrder.Status.ACTIVE,
            expires_at__lte=now,
        ).update(status=FoodOrder.Status.EXPIRED)

        # Get donation totals grouped by month.
        monthly_data = (
            FoodOrder.objects
            .annotate(month=TruncMonth("created_at"))
            .values("month")
            .annotate(total=Count("id"))
            .order_by("month")
        )

        monthly_lookup = {
            item["month"].strftime("%Y-%m"): item["total"]
            for item in monthly_data
            if item["month"]
        }

        # Build the last six months, including months with zero donations.
        today = timezone.localdate()
        monthly_donations = []

        for offset in range(5, -1, -1):
            month_index = today.month - offset
            year = today.year + (month_index - 1) // 12
            month = (month_index - 1) % 12 + 1

            month_key = f"{year}-{month:02d}"
            month_date = date(year, month, 1)

            monthly_donations.append({
                "month": month_date.strftime("%b %Y"),
                "total": monthly_lookup.get(month_key, 0),
            })

        return Response({
            "total_orders": FoodOrder.objects.count(),
            "active_orders": FoodOrder.objects.filter(
                status=FoodOrder.Status.ACTIVE
            ).count(),
            "in_process_orders": FoodOrder.objects.filter(
                status=FoodOrder.Status.IN_PROCESS
            ).count(),
            "completed_orders": FoodOrder.objects.filter(
                status=FoodOrder.Status.COMPLETED
            ).count(),
            "not_picked_up_orders": FoodOrder.objects.filter(
                status=FoodOrder.Status.NOT_PICKED_UP
            ).count(),
            "expired_orders": FoodOrder.objects.filter(
                status=FoodOrder.Status.EXPIRED
            ).count(),
            "monthly_donations": monthly_donations,
        })
        
class AdminRecentOrdersView(APIView):
    permission_classes = [IsAuthenticated]

    def get(self, request):
        if request.user.role != "ADMIN":
            return Response(
                {"error": "Only administrators can view recent orders."},
                status=status.HTTP_403_FORBIDDEN,
            )

        orders = (
            FoodOrder.objects
            .select_related("restaurant", "accepted_by")
            .order_by("-created_at")[:10]
        )

        recent_orders = []

        for order in orders:
            volunteer_name = (
                order.accepted_by.full_name
                if order.accepted_by
                else "Not Assigned"
            )

            volunteer_mobile = (
                get_volunteer_mobile(order.accepted_by)
                if order.accepted_by
                else ""
            )

            recent_orders.append({
                "id": order.id,
                "order_code": order.order_code,
                "restaurant_name": order.restaurant.full_name,
                "items": get_order_items(order),
                "volunteer_name": volunteer_name,
                "volunteer_mobile": volunteer_mobile,
                "status": order.status,
                "created_at": order.created_at,
            })

        return Response({"orders": recent_orders})

class AdminFoodDonationsView(APIView):
    permission_classes = [IsAuthenticated]

    def get(self, request):
        if request.user.role != "ADMIN":
            return Response(
                {"error": "Only administrators can view food donations."},
                status=status.HTTP_403_FORBIDDEN,
            )

        search = request.query_params.get("search", "").strip()
        selected_status = request.query_params.get("status", "").strip().upper()

        orders = (
            FoodOrder.objects
            .select_related("restaurant", "accepted_by")
            .prefetch_related("items", "contacts", "pickup_attempts__volunteer")
            .order_by("-created_at")
        )

        if search:
            orders = orders.filter(
                Q(order_code__icontains=search)
                | Q(restaurant__full_name__icontains=search)
            )

        valid_statuses = [choice[0] for choice in FoodOrder.Status.choices]

        if selected_status and selected_status != "ALL":
            if selected_status not in valid_statuses:
                return Response(
                    {"error": "Invalid donation status."},
                    status=status.HTTP_400_BAD_REQUEST,
                )
            orders = orders.filter(status=selected_status)

        donation_list = []

        for order in orders:
            attempts = []

            for attempt in order.pickup_attempts.all().order_by("-attempted_at"):
                attempts.append({
                    "volunteer_name": (
                        attempt.volunteer.full_name
                        if attempt.volunteer else "Unknown"
                    ),
                    "volunteer_mobile": (
                        get_volunteer_mobile(attempt.volunteer)
                        if attempt.volunteer else ""
                    ),
                    "result": attempt.result,
                    "attempted_at": attempt.attempted_at,
                })

            donation_list.append({
                "id": order.id,
                "order_code": order.order_code,
                "restaurant_name": order.restaurant.full_name,
                "items": get_order_items(order),
                "status": order.status,
                "expiry_hours": order.expiry_hours,
                "created_at": order.created_at,
                "expires_at": order.expires_at,
                "pickup_address": order.pickup_address,
                "pickup_district": order.pickup_district,
                "pickup_state": order.pickup_state,
                "pickup_pincode": order.pickup_pincode,
                "pickup_landmark": order.pickup_landmark,
                "contacts": get_order_contacts(order),
                "volunteer_name": (
                    order.accepted_by.full_name
                    if order.accepted_by else "Not Assigned"
                ),
                "volunteer_mobile": (
                    get_volunteer_mobile(order.accepted_by)
                    if order.accepted_by else ""
                ),
                "pickup_attempts": attempts,
            })

        return Response({
            "total": len(donation_list),
            "donations": donation_list,
        })
        
class AdminReportsView(APIView):
    permission_classes = [IsAuthenticated]

    def get(self, request):
        if request.user.role != "ADMIN":
            return Response(
                {"message": "You do not have permission to view reports."},
                status=status.HTTP_403_FORBIDDEN,
            )

        orders = FoodOrder.objects.all()

        # Overall donation statistics
        summary = {
            "total_donations": orders.count(),
            "active_donations": orders.filter(status="ACTIVE").count(),
            "in_process_donations": orders.filter(status="IN_PROCESS").count(),
            "completed_donations": orders.filter(status="COMPLETED").count(),
            "not_picked_up_donations": orders.filter(status="NOT_PICKED_UP").count(),
            "expired_donations": orders.filter(status="EXPIRED").count(),
            "total_restaurants": orders.values("restaurant_id").distinct().count(),
            "total_volunteers": (
                PickupAttempt.objects
                .filter(volunteer__isnull=False)
                .values("volunteer_id")
                .distinct()
                .count()
            ),
        }

        # Restaurant-wise contributions
        restaurant_reports = (
            orders
            .values("restaurant_id", "restaurant__full_name")
            .annotate(
                total_donations=Count("id"),
                completed_donations=Count(
                    "id",
                    filter=Q(status="COMPLETED"),
                ),
            )
            .order_by("-total_donations")
        )

        restaurants = [
            {
                "restaurant_id": item["restaurant_id"],
                "restaurant_name": item["restaurant__full_name"],
                "total_donations": item["total_donations"],
                "completed_donations": item["completed_donations"],
            }
            for item in restaurant_reports
        ]

        # Volunteer-wise pickup performance
        volunteer_reports = (
            PickupAttempt.objects
            .filter(volunteer__isnull=False)
            .values("volunteer_id", "volunteer__full_name")
            .annotate(
                total_attempts=Count("id"),
                successful_pickups=Count(
                    "id",
                    filter=Q(result="COMPLETED"),
                ),
                unsuccessful_pickups=Count(
                    "id",
                    filter=Q(result="NOT_PICKED_UP"),
                ),
            )
            .order_by("-successful_pickups")
        )

        volunteers = [
            {
                "volunteer_id": item["volunteer_id"],
                "volunteer_name": item["volunteer__full_name"],
                "total_attempts": item["total_attempts"],
                "successful_pickups": item["successful_pickups"],
                "unsuccessful_pickups": item["unsuccessful_pickups"],
            }
            for item in volunteer_reports
        ]

        # Monthly donation trends – latest six months
        today = timezone.localdate()
        monthly_reports = []

        for offset in range(5, -1, -1):
            month_number = today.month - offset
            year = today.year

            while month_number <= 0:
                month_number += 12
                year -= 1

            monthly_count = orders.filter(
                created_at__year=year,
                created_at__month=month_number,
            ).count()

            month_date = today.replace(year=year, month=month_number, day=1)

            monthly_reports.append({
                "month": month_date.strftime("%b %Y"),
                "total_donations": monthly_count,
            })

        return Response({
            "summary": summary,
            "restaurants": restaurants,
            "volunteers": volunteers,
            "monthly_reports": monthly_reports,
        })


class AdminReportsView(APIView):
    permission_classes = [IsAuthenticated]

    def get(self, request):
        from datetime import date
        from django.db.models import Count, Q
        from django.db.models.functions import TruncMonth
        from django.utils import timezone
        from orders.models import FoodOrder, PickupAttempt

        if request.user.role != "ADMIN":
            return Response(
                {"error": "You do not have permission to view reports."},
                status=status.HTTP_403_FORBIDDEN
            )

        today = timezone.localdate()
        current_month = date(today.year, today.month, 1)

        # Calculate the first day of the month five months ago.
        month_number = current_month.month - 5
        year = current_month.year

        while month_number <= 0:
            month_number += 12
            year -= 1

        start_month = date(year, month_number, 1)

        orders = FoodOrder.objects.all()

        # Overall donation statistics
        total_donations = orders.count()

        status_counts = {
            "ACTIVE": orders.filter(status="ACTIVE").count(),
            "IN_PROCESS": orders.filter(status="IN_PROCESS").count(),
            "COMPLETED": orders.filter(status="COMPLETED").count(),
            "NOT_PICKED_UP": orders.filter(status="NOT_PICKED_UP").count(),
            "EXPIRED": orders.filter(status="EXPIRED").count(),
        }

        # Restaurant contributions
        restaurant_data = list(
            orders.values("restaurant__full_name")
            .annotate(total_donations=Count("id"))
            .order_by("-total_donations")[:10]
        )

        restaurants = [
            {
                "restaurant_name": item["restaurant__full_name"],
                "total_donations": item["total_donations"],
            }
            for item in restaurant_data
        ]

        # Volunteer pickup performance from actual pickup attempts
        volunteer_data = PickupAttempt.objects.filter(
            volunteer__isnull=False
        ).values(
            "volunteer__full_name"
        ).annotate(
            total_attempts=Count("id"),
            successful_pickups=Count(
                "id",
                filter=Q(result="COMPLETED")
            ),
            unsuccessful_pickups=Count(
                "id",
                filter=Q(result="NOT_PICKED_UP")
            )
        ).order_by("-successful_pickups", "-total_attempts")

        volunteers = [
            {
                "volunteer_name": item["volunteer__full_name"],
                "total_attempts": item["total_attempts"],
                "successful_pickups": item["successful_pickups"],
                "unsuccessful_pickups": item["unsuccessful_pickups"],
            }
            for item in volunteer_data
        ]

        # Monthly donation trends
        monthly_data = (
            orders.filter(created_at__date__gte=start_month)
            .annotate(month=TruncMonth("created_at"))
            .values("month")
            .annotate(total=Count("id"))
            .order_by("month")
        )

        monthly_lookup = {
            item["month"].strftime("%Y-%m"): item["total"]
            for item in monthly_data
        }

        monthly_donations = []

        for offset in range(6):
            month = start_month.month + offset
            month_year = start_month.year

            while month > 12:
                month -= 12
                month_year += 1

            month_date = date(month_year, month, 1)
            month_key = month_date.strftime("%Y-%m")

            monthly_donations.append({
                "month": month_date.strftime("%b %Y"),
                "total": monthly_lookup.get(month_key, 0),
            })

        return Response({
            "total_donations": total_donations,
            "completed_pickups": status_counts["COMPLETED"],
            "status_counts": status_counts,
            "restaurants": restaurants,
            "volunteers": volunteers,
            "monthly_donations": monthly_donations,
        })
