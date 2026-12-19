from django.core.management.base import BaseCommand

from orders.services import expire_food_orders


class Command(BaseCommand):

    help = "Update expired food donation orders"

    def handle(self, *args, **options):

        result = expire_food_orders()

        self.stdout.write(
            self.style.SUCCESS(
                "Food expiry processing completed."
            )
        )

        self.stdout.write(
            f"Expired orders: {result['expired']}"
        )

        self.stdout.write(
            f"Not picked up orders: "
            f"{result['not_picked_up']}"
        )