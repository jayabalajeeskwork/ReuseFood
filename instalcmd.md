cd ReuseFood
cd RFBackend

py -m venv venv

venv\Scripts\activate

pip install django djangorestframework django-cors-headers
pip install mysqlclient djangorestframework-simplejwt Pillow

django-admin startproject config .

py manage.py startapp users
py manage.py startapp authentication

py manage.py makemigrations
py manage.py migrate
py manage.py runserver

CREATE DATABASE reusefood
CHARACTER SET utf8mb4
COLLATE utf8mb4_unicode_ci;

python manage.py shell

from users.models import User

User.objects.create_user(
    full_name="ReuseFood Admin",
    email="admin@reusefood.com",
    password="Admin@12345",
    role="ADMIN"
)
exit()
pip install -r requirements.txt

from users.models import User

User.objects.create_user(
    full_name="ReuseFood Admin",
    email="admin@reusefood.com",
    password="Admin@12345",
    role="ADMIN"
)