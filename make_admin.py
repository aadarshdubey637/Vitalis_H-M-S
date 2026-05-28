from app import create_app
from models import db, User

app = create_app()

def make_all_admins():
    with app.app_context():
        users = User.query.all()
        if not users:
            print("No users found in database.")
            return
        
        for user in users:
            user.is_admin = True
            print(f"User {user.email} is now an ADMIN.")
        
        db.session.commit()
        print("Successfully updated all users to Admin status.")

if __name__ == "__main__":
    make_all_admins()
