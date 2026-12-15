from app import app
from extensions import db, bcrypt
from models.user import User
from getpass import getpass

with app.app_context():

    name = input("Enter Admin Name: ")
    email = input("Enter Admin Email: ")
    password = getpass("Enter Admin Password: ")

    existing_admin = User.query.filter_by(email=email).first()

    if existing_admin:
        print("User with this email already exists!")

    else:
        hashed_password = bcrypt.generate_password_hash(
            password
        ).decode('utf-8')

        admin = User(
            name=name,
            email=email,
            password=hashed_password,
            role='admin'
        )

        db.session.add(admin)
        db.session.commit()

        print("Admin account created successfully!")