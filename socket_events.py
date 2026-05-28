from flask_socketio import join_room, leave_room, emit
from flask import request, session
from flask_login import current_user
from models import Notification, db

def register_socket_events(socketio):
    """Register all socket.io events for the application."""
    
    @socketio.on('connect')
    def handle_connect():
        """Handle socket connection and assign user to their specific room."""
        # Patient/User Login via Google or Phone
        if current_user.is_authenticated:
            # All logged-in users are patients/users
            role = "admin" if current_user.is_admin else "patient"
            user_id = current_user.id
            room = f"{role}_{user_id}"
            join_room(room)
            print(f"DEBUG: {role.capitalize()} {user_id} connected and joined room: {room}")
            
        # Doctor Login via Session
        elif "doctor_id" in session:
            doctor_id = session.get("doctor_id")
            room = f"doctor_{doctor_id}"
            join_room(room)
            print(f"DEBUG: Doctor {doctor_id} connected and joined room: {room}")
            
        # Hospital - Using license_number or hospital_id from query params or referer
        # If hospital is on the dashboard, we can use their ID.
        # This part depends on how hospital is identified in the request.
        else:
            print("DEBUG: Anonymous user connected.")

    @socketio.on('join_hospital_room')
    def handle_join_hospital(data):
        """Explicitly join hospital room (e.g., from hospital dashboard)."""
        hospital_id = data.get("hospital_id")
        if hospital_id:
            room = f"hospital_{hospital_id}"
            join_room(room)
            print(f"DEBUG: Joined hospital room: {room}")

    @socketio.on('mark_as_read')
    def handle_mark_as_read(data):
        """Mark a notification as read via socket.io."""
        notif_id = data.get("id")
        if notif_id:
            try:
                notif = Notification.query.get(notif_id)
                if notif:
                    notif.status = 'read'
                    db.session.commit()
                    emit('status_updated', {"id": notif_id, "status": "read"})
            except Exception as e:
                db.session.rollback()
                print(f"DEBUG: Error marking as read: {str(e)}")

    @socketio.on('disconnect')
    def handle_disconnect():
        """Log disconnection for debugging."""
        print("DEBUG: Client disconnected.")
