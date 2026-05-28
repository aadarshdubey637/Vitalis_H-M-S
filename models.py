from datetime import datetime

from flask_login import UserMixin
from flask_sqlalchemy import SQLAlchemy

# SQLAlchemy instance initialized in app.py via init_app
db = SQLAlchemy()


class User(db.Model, UserMixin):
    """Application user."""

    id = db.Column(db.Integer, primary_key=True)
    name = db.Column(db.String(100), nullable=False)
    email = db.Column(db.String(120), unique=True, nullable=False, index=True)
    password_hash = db.Column(db.String(255), nullable=False)
    mobile = db.Column(db.String(20), unique=True, nullable=True)
    created_at = db.Column(db.DateTime, default=datetime.utcnow)
    is_admin = db.Column(db.Boolean, nullable=False, default=False)

    appointments = db.relationship("Appointment", back_populates="user", lazy="dynamic")


class Hospital(db.Model):
    """Hospital information."""

    id = db.Column(db.Integer, primary_key=True)
    name = db.Column(db.String(150), nullable=False)
    location = db.Column(db.String(200), nullable=False)
    phone = db.Column(db.String(20), nullable=True)
    facilities = db.Column(db.String(255), nullable=True) # e.g. "Emergency, ICU, Pharmacy"
    rating = db.Column(db.Float, default=0.0)
    description = db.Column(db.Text, nullable=True)
    image_filename = db.Column(db.String(255), nullable=True)
    
    # New registration fields
    license_number = db.Column(db.String(100), unique=True, nullable=True)
    license_image = db.Column(db.String(255), nullable=True)
    hospital_images = db.Column(db.Text, nullable=True) # JSON or comma-separated list of filenames
    is_approved = db.Column(db.Boolean, default=False)
    registration_date = db.Column(db.DateTime, default=datetime.utcnow)

    doctors = db.relationship("Doctor", back_populates="hospital", lazy="dynamic")


class Doctor(db.Model):
    """Doctor information used for appointments."""

    id = db.Column(db.Integer, primary_key=True)
    name = db.Column(db.String(100), nullable=False)
    email = db.Column(db.String(120), unique=True, nullable=True)
    phone = db.Column(db.String(20), unique=True, nullable=True)
    password_hash = db.Column(db.String(255), nullable=True)
    specialization = db.Column(db.String(100), nullable=False)
    image_filename = db.Column(db.String(255), nullable=True)
    fees = db.Column(db.Integer, default=500)
    available = db.Column(db.Boolean, default=True)
    timings = db.Column(db.String(100), nullable=True) # e.g. "10:00 AM - 05:00 PM"
    experience = db.Column(db.Integer, default=0)
    bio = db.Column(db.Text, nullable=True)
    recommendation_rate = db.Column(db.Integer, default=85)
    
    hospital_id = db.Column(db.Integer, db.ForeignKey("hospital.id"), nullable=False)
    hospital = db.relationship("Hospital", back_populates="doctors")

    appointments = db.relationship("Appointment", back_populates="doctor", lazy="dynamic")


class Appointment(db.Model):
    """Patient appointment bookings."""

    id = db.Column(db.Integer, primary_key=True)
    patient_name = db.Column(db.String(120), nullable=False)
    email = db.Column(db.String(120), nullable=False)
    phone = db.Column(db.String(20), nullable=False)

    date = db.Column(db.Date, nullable=False)
    time_slot = db.Column(db.String(20), nullable=True) # e.g., "10:00 AM"
    message = db.Column(db.Text, nullable=True)

    status = db.Column(db.String(20), nullable=False, default="Booked")

    created_at = db.Column(db.DateTime, default=datetime.utcnow)

    user_id = db.Column(db.Integer, db.ForeignKey("user.id"), nullable=False)
    doctor_id = db.Column(db.Integer, db.ForeignKey("doctor.id"), nullable=False)

    user = db.relationship("User", back_populates="appointments")
    doctor = db.relationship("Doctor", back_populates="appointments")


class Review(db.Model):
    """Hospital reviews and ratings by patients."""

    id = db.Column(db.Integer, primary_key=True)
    rating = db.Column(db.Float, nullable=False)
    comment = db.Column(db.Text, nullable=False)
    created_at = db.Column(db.DateTime, default=datetime.utcnow)

    user_id = db.Column(db.Integer, db.ForeignKey("user.id"), nullable=False)
    hospital_id = db.Column(db.Integer, db.ForeignKey("hospital.id"), nullable=False)

    user = db.relationship("User")
    hospital = db.relationship("Hospital", backref=db.backref("reviews", lazy="dynamic"))


class Notification(db.Model):
    """System-wide notification for patients, doctors, and hospitals."""
    id = db.Column(db.Integer, primary_key=True)
    user_id = db.Column(db.Integer, nullable=False) # Maps to User.id, Doctor.id, or Hospital.id based on role
    role = db.Column(db.String(20), nullable=False) # 'patient', 'doctor', 'hospital', 'admin'
    message = db.Column(db.Text, nullable=False)
    status = db.Column(db.String(20), default="unread") # 'unread', 'read'
    created_at = db.Column(db.DateTime, default=datetime.utcnow)

