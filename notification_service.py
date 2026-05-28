from models import db, Notification
from flask_socketio import emit

def create_notification(user_id, message, role):
    """
    Creates a new notification in the database and emits it via Socket.IO.
    :param user_id: ID of the target recipient (User, Doctor, or Hospital ID)
    :param message: The notification message
    :param role: 'patient', 'doctor', 'hospital', or 'admin'
    """
    from app import socketio  # Deferred import to avoid circular dependency
    
    print(f"DEBUG: Creating notification for {role}_{user_id}: {message}")
    
    try:
        # Ensure user_id is integer for consistency
        uid = int(user_id)
        
        # 1. Save notification to database
        new_notif = Notification(
            user_id=uid,
            message=message,
            role=role,
            status='unread'
        )
        db.session.add(new_notif)
        db.session.commit()
        print(f"DEBUG: Notification saved to DB with ID: {new_notif.id}")
        
        # 2. Emit via Socket.IO to the specific room
        # Room name format: "{role}_{user_id}" e.g., "doctor_12", "patient_5"
        room = f"{role}_{uid}"
        
        # Prepare data for frontend
        notif_data = {
            "id": new_notif.id,
            "message": message,
            "role": role,
            "created_at": new_notif.created_at.strftime('%Y-%m-%d %H:%M:%S'),
            "status": "unread"
        }
        
        print(f"DEBUG: Emitting notification to room {room}")
        socketio.emit('new_notification', notif_data, room=room)
        print(f"DEBUG: Socket.IO emit complete")
        return True
    except Exception as e:
        print(f"DEBUG: Error creating notification: {str(e)}")
        import traceback
        traceback.print_exc()
        db.session.rollback()
        return False

def get_unread_notifications(user_id, role):
    """Fetch unread notifications for a specific user and role."""
    return Notification.query.filter_by(user_id=user_id, role=role, status='unread').order_by(Notification.created_at.desc()).all()

def cleanup_old_notifications(days=30):
    """Delete notifications older than specified days."""
    from datetime import datetime, timedelta
    cutoff = datetime.utcnow() - timedelta(days=days)
    try:
        deleted_count = Notification.query.filter(Notification.created_at < cutoff).delete()
        db.session.commit()
        if deleted_count > 0:
            print(f"DEBUG: Cleaned up {deleted_count} old notifications.")
        return deleted_count
    except Exception as e:
        db.session.rollback()
        print(f"DEBUG: Error during notification cleanup: {str(e)}")
        return 0
