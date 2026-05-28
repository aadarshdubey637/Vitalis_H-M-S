from app import create_app
from flask_mail import Mail, Message
import os

app = create_app()

def test_send_mail():
    with app.app_context():
        print("--- Mail Config Debug ---")
        print(f"MAIL_SERVER: {app.config.get('MAIL_SERVER')}")
        print(f"MAIL_PORT: {app.config.get('MAIL_PORT')}")
        print(f"MAIL_USE_TLS: {app.config.get('MAIL_USE_TLS')}")
        print(f"MAIL_USERNAME: {app.config.get('MAIL_USERNAME')}")
        print(f"MAIL_PASSWORD: {'SET' if app.config.get('MAIL_PASSWORD') else 'NOT SET'}")
        print(f"MAIL_DEFAULT_SENDER: {app.config.get('MAIL_DEFAULT_SENDER')}")
        print("-------------------------")

        # Get mail object from app (it was initialized in create_app)
        # We need to find it in extensions
        mail = app.extensions.get('mail')
        
        if not mail:
            print("Error: Mail extension not found in app.")
            return

        recipient = app.config.get('MAIL_USERNAME') # Send to self for testing
        if not recipient:
            print("Error: MAIL_USERNAME not set. Cannot send test mail.")
            return

        print(f"Attempting to send test mail to: {recipient}...")
        try:
            msg = Message(
                "HMS Test Mail",
                recipients=[recipient],
                body="This is a test email from the Hospital Management System to verify SMTP settings.",
                sender=app.config.get('MAIL_DEFAULT_SENDER')
            )
            mail.send(msg)
            print("SUCCESS: Mail sent successfully!")
        except Exception as e:
            print(f"FAILED: Error sending mail: {e}")

if __name__ == "__main__":
    test_send_mail()
