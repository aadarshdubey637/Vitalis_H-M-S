import os


class Config:
    """Base configuration for the Hospital Management System."""

    # Change this in production or set SECRET_KEY env var
    SECRET_KEY = os.environ.get("SECRET_KEY", "aadarshdubey")

    # Default MySQL connection string; update with your own credentials or set DATABASE_URL env var
    SQLALCHEMY_DATABASE_URI = os.environ.get(
        "DATABASE_URL",
        "mysql+pymysql://root:Bhopal%401@localhost/hospital_db",
    )

    SQLALCHEMY_TRACK_MODIFICATIONS = False

    # Gemini API key: set GEMINI_API_KEY env var or add to .env file
    GEMINI_API_KEY = os.environ.get("GEMINI_API_KEY", "")

    # Outgoing email (appointment confirmation)
    MAIL_SERVER = os.environ.get("MAIL_SERVER", "smtp.gmail.com")
    MAIL_PORT = int(os.environ.get("MAIL_PORT", "587"))
    MAIL_USE_TLS = os.environ.get("MAIL_USE_TLS", "true").lower() == "true"
    MAIL_USE_SSL = os.environ.get("MAIL_USE_SSL", "false").lower() == "true"
    MAIL_USERNAME = os.environ.get("MAIL_USERNAME")  # your email address
    MAIL_PASSWORD = os.environ.get("MAIL_PASSWORD")  # app password / smtp password
    MAIL_DEFAULT_SENDER = os.environ.get("MAIL_DEFAULT_SENDER", MAIL_USERNAME)

    # Google Places API key
    GOOGLE_MAPS_API_KEY = os.environ.get("GOOGLE_MAPS_API_KEY", "AIzaSyDHyQFW9m00SAuaPPZBySEX6BOrw9j_uiM")

    # Google OAuth settings
    GOOGLE_CLIENT_ID = os.environ.get("GOOGLE_CLIENT_ID")
    GOOGLE_CLIENT_SECRET = os.environ.get("GOOGLE_CLIENT_SECRET")

