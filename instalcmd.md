cd ReuseFood
cd RFBackend

py -m venv venv

venv\Scripts\activate

pip install django djangorestframework django-cors-headers
pip install mysqlclient djangorestframework-simplejwt Pillow

django-admin startproject config .

py manage.py startapp users
py manage.py startapp authentication

