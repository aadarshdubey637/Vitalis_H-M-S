import random
from datetime import datetime, timedelta
import os
import requests

# Load .env from the same folder as this file (project root)
# Falls back to .env.example if .env does not exist
_base_dir = os.path.dirname(os.path.abspath(__file__))
from dotenv import load_dotenv
if not load_dotenv(os.path.join(_base_dir, ".env")):
    load_dotenv(os.path.join(_base_dir, ".env.example"))

from flask import (
    Flask,
    redirect,
    url_for,
    flash,
    request,
    jsonify,
    session,
    g,
    send_from_directory,
)
from flask_login import (
    LoginManager,
    login_user,
    logout_user,
    login_required,
    current_user,
)
from translations import get_translation
from werkzeug.security import generate_password_hash, check_password_hash
from werkzeug.utils import secure_filename
from flask import current_app

# Prefer new official SDK (google-genai); fallback to legacy (google-generativeai)
try:
    from google import genai as genai_sdk
    _gemini_sdk = "new"
except ImportError:
    try:
        import google.generativeai as genai_sdk
        _gemini_sdk = "legacy"
    except ImportError:
        genai_sdk = None
        _gemini_sdk = None

from config import Config
from models import db, User, Doctor, Appointment, Hospital
from flask_mail import Mail, Message
from functools import wraps
from authlib.integrations.flask_client import OAuth
from flask_socketio import SocketIO
from flask_cors import CORS

# Allow OAuth over HTTP for local development
os.environ['OAUTHLIB_INSECURE_TRANSPORT'] = '1'

# Initialize SocketIO globally
socketio = SocketIO(cors_allowed_origins="*", async_mode='threading')

def create_app() -> Flask:
    """Application factory for the Hospital Management System."""
    app = Flask(__name__)
    app.config.from_object(Config)
    
    # Session security settings for OAuth
    app.config['SESSION_COOKIE_SAMESITE'] = 'Lax'
    app.config['SESSION_COOKIE_SECURE'] = False  # Set to True in production with HTTPS
    app.config['SESSION_COOKIE_HTTPONLY'] = True

    # Initialize extensions
    CORS(app, supports_credentials=True)
    db.init_app(app)
    mail = Mail(app)
    oauth = OAuth(app)
    socketio.init_app(app)

    # Register Socket.IO events
    from socket_events import register_socket_events
    register_socket_events(socketio)

    # Google OAuth Setup
    google = oauth.register(
        name='google',
        client_id=app.config.get('GOOGLE_CLIENT_ID'),
        client_secret=app.config.get('GOOGLE_CLIENT_SECRET'),
        server_metadata_url='https://accounts.google.com/.well-known/openid-configuration',
        client_kwargs={
            'scope': 'openid email profile'
        }
    )

    login_manager = LoginManager()
    login_manager.login_view = "login"
    login_manager.login_message_category = "warning"
    login_manager.init_app(app)

    @login_manager.unauthorized_handler
    def unauthorized():
        if request.headers.get('Accept') == 'application/json' or request.is_json:
            return jsonify({"success": False, "message": "Please login to continue."}), 401
        return redirect(url_for('login'))

    @app.before_request
    def load_translations_before_request():
        from translations import load_translations
        lang = session.get('language', 'en')
        g.translations = load_translations(lang)
        g.current_lang = lang

    @app.context_processor
    def inject_translations():
        return dict(t=g.translations, get_translation=get_translation)

    @login_manager.user_loader
    def load_user(user_id: str):
        return User.query.get(int(user_id))

    # Database setup and seed data
    with app.app_context():
        db.create_all()
        # Cleanup old notifications on startup
        from notification_service import cleanup_old_notifications
        cleanup_old_notifications(days=30)
        
        # Mark existing hospitals as approved if they don't have is_approved set
        try:
            existing_hospitals = Hospital.query.filter_by(is_approved=None).all()
            for h in existing_hospitals:
                h.is_approved = True
            if existing_hospitals:
                db.session.commit()
        except Exception as e:
            db.session.rollback()
            # This might fail if columns don't exist yet, which is fine during first run/migration
            app.logger.warning(f"Initial hospital approval sync skipped: {e}")
        
        # Seed initial data
        seed_doctors()

    def admin_required(view_func):
        @wraps(view_func)
        @login_required
        def wrapped(*args, **kwargs):
            if not current_user.is_admin:
                if request.headers.get('Accept') == 'application/json' or request.is_json:
                    return jsonify({"success": False, "message": get_translation('messages.access_denied')}), 403
                flash(get_translation('messages.access_denied'), "danger")
                return redirect(url_for("index"))
            return view_func(*args, **kwargs)

        return wrapped

    @app.route("/api/notifications/unread")
    def get_unread_notifs():
        """Fetch unread notifications for the current user/doctor."""
        from notification_service import get_unread_notifications
        
        # Determine role and ID
        if current_user.is_authenticated:
            role = "admin" if current_user.is_admin else "patient"
            user_id = current_user.id
        elif "doctor_id" in session:
            role = "doctor"
            user_id = session.get("doctor_id")
        else:
            return jsonify([])

        notifs = get_unread_notifications(user_id, role)
        return jsonify([{
            "id": n.id,
            "message": n.message,
            "created_at": n.created_at.strftime('%Y-%m-%d %H:%M:%S'),
            "status": n.status
        } for n in notifs])

    @app.route("/api/notifications/clear-all", methods=["POST"])
    def clear_notifications():
        """Mark all notifications as read."""
        from models import Notification
        if current_user.is_authenticated:
            role = "admin" if current_user.is_admin else "patient"
            user_id = current_user.id
        elif "doctor_id" in session:
            role = "doctor"
            user_id = session.get("doctor_id")
        else:
            return jsonify({"success": False}), 401
            
        Notification.query.filter_by(user_id=user_id, role=role, status='unread').update({"status": "read"})
        db.session.commit()
        return jsonify({"success": True})

    @app.route("/api/test-notif/<string:role>/<int:uid>")
    def test_notif(role, uid):
        """Test route to manually trigger a notification."""
        from notification_service import create_notification
        msg = f"Test Notification at {datetime.now().strftime('%H:%M:%S')}"
        success = create_notification(uid, msg, role)
        return jsonify({"success": success, "room": f"{role}_{uid}", "message": msg})

    @app.route("/set_language/<lang>")
    def set_language(lang):
        """Switch language and redirect back."""
        if lang in ['en', 'hi']:
            session['language'] = lang
        return redirect(request.referrer or url_for('index'))

    @app.route("/api/get_translations")
    def get_translations():
        """API endpoint to get all translations for current language."""
        from translations import load_translations
        # Priority: Query Parameter > Session > Default 'en'
        lang = request.args.get('lang') or session.get('language', 'en')
        translations = load_translations(lang)
        return jsonify(translations)

    @app.route("/api/hospitals")
    def api_hospitals():
        """API endpoint to get approved hospitals."""
        search_query = request.args.get("q", "").strip()
        if search_query:
            hospitals = Hospital.query.filter(
                (Hospital.is_approved == True) & 
                ((Hospital.name.ilike(f"%{search_query}%")) |
                 (Hospital.location.ilike(f"%{search_query}%")))
            ).all()
        else:
            hospitals = Hospital.query.filter_by(is_approved=True).all()
            
        return jsonify([{
            "id": h.id,
            "name": h.name,
            "location": h.location,
            "rating": h.rating,
            "facilities": h.facilities,
            "image_filename": h.image_filename
        } for h in hospitals])

    @app.route("/api/doctors")
    def api_doctors():
        """API endpoint to get all doctors."""
        doctors = Doctor.query.all()
        return jsonify([{
            "id": d.id,
            "name": d.name,
            "specialization": d.specialization,
            "fees": d.fees,
            "available": d.available,
            "image_filename": d.image_filename,
            "hospital_name": d.hospital.name if d.hospital else None
        } for d in doctors])

    @app.route("/api/check-availability", methods=["POST"])
    def api_check_availability():
        """API endpoint to check doctor availability."""
        data = request.get_json()
        doctor_id = data.get("doctor_id")
        date_str = data.get("date")
        time_slot = data.get("time_slot")
        
        if not all([doctor_id, date_str, time_slot]):
            return jsonify({"available": False, "error": "Missing parameters"}), 400
            
        try:
            booking_date = datetime.strptime(date_str, '%Y-%m-%d').date()
            existing = Appointment.query.filter_by(
                doctor_id=doctor_id,
                date=booking_date,
                time_slot=time_slot
            ).filter(Appointment.status != 'Cancelled').first()
            
            return jsonify({"available": existing is None})
        except Exception as e:
            return jsonify({"available": False, "error": str(e)}), 500

    @app.route("/api/book", methods=["POST"])
    @login_required
    def api_book():
        """API endpoint to book an appointment."""
        data = request.get_json()
        doctor_id = data.get("doctor_id")
        date_str = data.get("date")
        time_slot = data.get("time_slot")
        message = data.get("message", "")
        patient_name = data.get("patient_name")
        email = data.get("email")
        phone = data.get("phone")
        
        if not all([doctor_id, date_str, time_slot, patient_name, email, phone]):
            return jsonify({"success": False, "error": "Missing parameters"}), 400
            
        try:
            booking_date = datetime.strptime(date_str, '%Y-%m-%d').date()
            
            # Re-check availability
            existing = Appointment.query.filter_by(
                doctor_id=doctor_id,
                date=booking_date,
                time_slot=time_slot
            ).filter(Appointment.status != 'Cancelled').first()
            
            if existing:
                return jsonify({"success": False, "error": "Slot already booked"}), 400
                
            new_booking = Appointment(
                user_id=current_user.id,
                doctor_id=doctor_id,
                date=booking_date,
                time_slot=time_slot,
                message=message,
                patient_name=patient_name,
                email=email,
                phone=phone,
                status='Booked'
            )
            db.session.add(new_booking)
            db.session.commit()
            
            return jsonify({"success": True, "booking_id": new_booking.id})
        except Exception as e:
            db.session.rollback()
            return jsonify({"success": False, "error": str(e)}), 500

    @app.route("/api/cancel-booking/<int:appointment_id>", methods=["POST"])
    @login_required
    def api_cancel_booking(appointment_id):
        """API endpoint to cancel an appointment."""
        appt = Appointment.query.get_or_404(appointment_id)
        if appt.user_id != current_user.id:
            return jsonify({"success": False, "error": "Unauthorized"}), 403
            
        try:
            appt.status = 'Cancelled'
            db.session.commit()
            return jsonify({"success": True})
        except Exception as e:
            db.session.rollback()
            return jsonify({"success": False, "error": str(e)}), 500

    @app.route("/api/appointments")
    @login_required
    def api_appointments():
        """API endpoint to get all user appointments."""
        appointments = Appointment.query.filter_by(user_id=current_user.id).order_by(Appointment.date.desc()).all()
        return jsonify([{
            "id": a.id,
            "date": a.date.strftime('%d %b %Y'),
            "full_date": a.date.strftime('%d %B %Y'),
            "time_slot": a.time_slot,
            "doctor_name": a.doctor.name,
            "doctor_specialization": a.doctor.specialization,
            "patient_name": a.patient_name,
            "email": a.email,
            "phone": a.phone,
            "status": a.status,
            "message": a.message
        } for a in appointments])

    @app.route("/api/doctor/<int:doctor_id>")
    def api_doctor_profile(doctor_id):
        """API endpoint to get doctor profile details."""
        doctor = Doctor.query.get_or_404(doctor_id)
        
        # Mock services for now, in real app these would be in DB
        services = [
            {"name": "General Consultation", "price": doctor.fees},
            {"name": "Follow-up Visit", "price": int(doctor.fees * 0.7)},
            {"name": "Emergency Consultation", "price": int(doctor.fees * 1.5)},
            {"name": "Medical Report", "price": 500}
        ]
        
        return jsonify({
            "id": doctor.id,
            "name": doctor.name,
            "specialization": doctor.specialization,
            "fees": doctor.fees,
            "available": doctor.available,
            "image_filename": doctor.image_filename,
            "bio": getattr(doctor, 'bio', None),
            "experience": getattr(doctor, 'experience', 5),
            "recommendation_rate": getattr(doctor, 'recommendation_rate', 98),
            "hospital": {
                "name": doctor.hospital.name if doctor.hospital else None,
                "location": doctor.hospital.location if doctor.hospital else None
            },
            "services": services
        })

    @app.route("/api/hospital/<int:hospital_id>")
    def api_hospital_detail(hospital_id):
        """API endpoint to get hospital details."""
        hospital = Hospital.query.get_or_404(hospital_id)
        doctors = Doctor.query.filter_by(hospital_id=hospital_id).all()
        reviews = Review.query.filter_by(hospital_id=hospital_id).all()
        
        return jsonify({
            "id": hospital.id,
            "name": hospital.name,
            "location": hospital.location,
            "rating": hospital.rating,
            "facilities": hospital.facilities,
            "image_filename": hospital.image_filename,
            "description": getattr(hospital, 'description', None),
            "phone": getattr(hospital, 'phone', '000-000-0000'),
            "doctors": [{
                "id": d.id,
                "name": d.name,
                "specialization": d.specialization,
                "image_filename": d.image_filename,
                "available": d.available,
                "fees": d.fees
            } for d in doctors],
            "reviews": [{
                "id": r.id,
                "user_name": r.user.name,
                "rating": r.rating,
                "comment": r.comment,
                "created_at": r.created_at.strftime('%d %B %Y')
            } for r in reviews]
        })

    @app.route("/api/user_status")
    def api_user_status():
        """Check current authentication status."""
        # Check if Gemini is configured
        api_key = (current_app.config.get("GEMINI_API_KEY") or "").strip()
        has_gemini = bool(api_key and genai_sdk is not None)

        status = {
            "is_authenticated": current_user.is_authenticated or "doctor_id" in session,
            "role": None,
            "name": None,
            "gemini_configured": has_gemini
        }
        
        if current_user.is_authenticated:
            status["role"] = "admin" if current_user.is_admin else "patient"
            status["name"] = current_user.name
        elif "doctor_id" in session:
            status["role"] = "doctor"
            status["name"] = session.get("doctor_name")
            
        return jsonify(status)

    @app.route("/api/dashboard")
    @login_required
    def api_dashboard():
        """API endpoint for user dashboard data."""
        appointments = Appointment.query.filter_by(user_id=current_user.id).all()
        
        total = len(appointments)
        upcoming = sum(1 for a in appointments if a.date >= datetime.utcnow().date() and a.status != 'Cancelled')
        past = sum(1 for a in appointments if a.date < datetime.utcnow().date())
        cancelled = sum(1 for a in appointments if a.status == 'Cancelled')
        
        recent = Appointment.query.filter_by(user_id=current_user.id).order_by(Appointment.date.desc()).limit(5).all()
        next_appt = Appointment.query.filter(
            Appointment.user_id == current_user.id,
            Appointment.date >= datetime.utcnow().date(),
            Appointment.status != 'Cancelled'
        ).order_by(Appointment.date.asc()).first()
        
        return jsonify({
            "stats": {
                "total": total,
                "upcoming": upcoming,
                "past": past,
                "cancelled": cancelled
            },
            "recent_appointments": [{
                "id": a.id,
                "date": a.date.strftime('%d %b %Y'),
                "doctor_name": a.doctor.name,
                "status": a.status
            } for a in recent],
            "next_appointment": {
                "id": next_appt.id,
                "date": next_appt.date.strftime('%d %b %Y'),
                "doctor_name": next_appt.doctor.name,
                "specialization": next_appt.doctor.specialization,
                "status": next_appt.status,
                "message": next_appt.message
            } if next_appt else None
        })

    # Routes
    @app.route("/")
    @login_required
    def index():
        """Home page showing approved hospitals (Discovery)."""
        hospitals = Hospital.query.filter_by(is_approved=True).all()
        doctors = Doctor.query.limit(4).all()
        
        if request.headers.get('Accept') == 'application/json':
            return jsonify({
                "hospitals": [{
                    "id": h.id,
                    "name": h.name,
                    "location": h.location,
                    "rating": h.rating,
                    "image_filename": h.image_filename
                } for h in hospitals],
                "doctors": [{
                    "id": d.id,
                    "name": d.name,
                    "specialization": d.specialization,
                    "image_filename": d.image_filename
                } for d in doctors]
            })
            
        return send_from_directory(os.path.join(_base_dir, 'frontend', 'dist'), 'index.html')

    @app.route("/hospitals")
    def hospitals():
        """List approved hospitals from database and external OSM for searches."""
        search_query = request.args.get("q", "").strip()
        hospitals_list = []
        
        # 1. Pehle database se approved hospitals load karein
        if search_query:
            db_hospitals = Hospital.query.filter(
                (Hospital.is_approved == True) & 
                ((Hospital.name.ilike(f"%{search_query}%")) |
                 (Hospital.location.ilike(f"%{search_query}%")))
            ).all()
        else:
            db_hospitals = Hospital.query.filter_by(is_approved=True).all()
            
        for h in db_hospitals:
            hospitals_list.append({
                "id": h.id,
                "name": h.name,
                "location": h.location,
                "rating": h.rating,
                "facilities": h.facilities or "Emergency & General Care",
                "image_filename": h.image_filename,
                "is_external": False
            })
            
        # 2. Agar search query hai, toh external OpenStreetMap (Nominatim) se results layein
        if search_query:
            try:
                # Nominatim API (Search any place by name)
                # It's better for "Ojas Hospital Bhopal" type of searches
                nominatim_url = f"https://nominatim.openstreetmap.org/search?q={search_query}+hospital&format=json&limit=10&addressdetails=1"
                headers = {'User-Agent': 'Vitalis-App/1.0'}
                
                print(f"DEBUG: STARTING NOMINATIM SEARCH FOR: {search_query}")
                response = requests.get(nominatim_url, headers=headers, timeout=10)
                print(f"DEBUG: NOMINATIM STATUS CODE: {response.status_code}")
                
                if response.status_code == 200:
                    data = response.json()
                    print(f"DEBUG: NOMINATIM RESULTS FOUND: {len(data)}")
                    
                    for item in data:
                        name = item.get("display_name", "").split(",")[0]
                        
                        # Case-insensitive check for duplicates
                        is_duplicate = False
                        for existing in hospitals_list:
                            if existing['name'].lower() == name.lower():
                                is_duplicate = True
                                break
                        
                        if is_duplicate:
                            continue
                            
                        lat = item.get("lat")
                        lon = item.get("lon")
                        
                        # Get a clean address from Nominatim parts
                        addr_data = item.get("address", {})
                        addr_parts = []
                        if addr_data.get("suburb"): addr_parts.append(addr_data.get("suburb"))
                        if addr_data.get("city") or addr_data.get("town"): 
                            addr_parts.append(addr_data.get("city") or addr_data.get("town"))
                        
                        address = ", ".join(addr_parts) if addr_parts else item.get("display_name", "").split(",")[1:4]
                        if isinstance(address, list): address = ", ".join(address).strip()
                        
                        hospitals_list.append({
                            "id": None,
                            "name": name,
                            "location": address or f"Coordinates: {lat}, {lon}",
                            "rating": "No rating",
                            "facilities": item.get("type", "Healthcare").replace("_", " ").capitalize(),
                            "image_filename": None,
                            "is_external": True,
                            "lat": lat,
                            "lon": lon
                        })
                else:
                    print(f"DEBUG: NOMINATIM ERROR: {response.text}")
            except Exception as e:
                print(f"DEBUG: EXCEPTION IN NOMINATIM SEARCH: {str(e)}")
                
        print(f"DEBUG: FINAL HOSPITAL LIST SIZE: {len(hospitals_list)}")
        
        if request.headers.get('Accept') == 'application/json':
            return jsonify({"hospitals": hospitals_list})
            
        return send_from_directory(os.path.join(_base_dir, 'frontend', 'dist'), 'index.html')

    @app.route("/hospital/<int:hospital_id>")
    def hospital_detail(hospital_id):
        """Show hospital details and associated doctors."""
        from models import Review
        hospital = Hospital.query.get_or_404(hospital_id)
        doctors = Doctor.query.filter_by(hospital_id=hospital_id).all()
        reviews = Review.query.filter_by(hospital_id=hospital_id).order_by(Review.created_at.desc()).all()
        
        if request.headers.get('Accept') == 'application/json':
            return jsonify({
                "hospital": {
                    "id": hospital.id,
                    "name": hospital.name,
                    "location": hospital.location,
                    "rating": hospital.rating,
                    "image_filename": hospital.image_filename,
                    "description": hospital.description,
                    "phone": hospital.phone,
                    "facilities": hospital.facilities
                },
                "doctors": [{
                    "id": d.id,
                    "name": d.name,
                    "specialization": d.specialization,
                    "available": d.available,
                    "image_filename": d.image_filename
                } for d in doctors],
                "reviews": [{
                    "id": r.id,
                    "rating": r.rating,
                    "comment": r.comment,
                    "user_name": r.user.name,
                    "created_at": r.created_at.strftime('%d %B %Y')
                } for r in reviews]
            })
        return send_from_directory(os.path.join(_base_dir, 'frontend', 'dist'), 'index.html')

    @app.route("/add-review/<int:hospital_id>", methods=["POST"])
    @login_required
    def add_review(hospital_id):
        """Add a patient review for a hospital."""
        from models import Review
        
        if request.is_json:
            data = request.get_json()
            rating = data.get("rating")
            comment = data.get("comment")
        else:
            rating = request.form.get("rating", type=float)
            comment = request.form.get("comment")

        if rating and comment:
            try:
                new_review = Review(
                    rating=rating,
                    comment=comment,
                    user_id=current_user.id,
                    hospital_id=hospital_id 
                )
                db.session.add(new_review)
                
                # Update hospital average rating
                hospital = Hospital.query.get(hospital_id)
                all_reviews = Review.query.filter_by(hospital_id=hospital_id).all()
                total_rating = sum([r.rating for r in all_reviews]) + float(rating)
                hospital.rating = round(total_rating / (len(all_reviews) + 1), 1)
                
                db.session.commit()
                if request.is_json or request.headers.get('Accept') == 'application/json':
                    return jsonify({"success": True, "message": get_translation('messages.review_success')})
                flash(get_translation('messages.review_success'), "success")
            except Exception as e:
                db.session.rollback()
                if request.is_json or request.headers.get('Accept') == 'application/json':
                    return jsonify({"success": False, "message": str(e)}), 500
                flash(f"Error adding review: {str(e)}", "danger")
        else:
            if request.is_json or request.headers.get('Accept') == 'application/json':
                return jsonify({"success": False, "message": "Rating and comment are required."}), 400
            flash("Rating and comment are required.", "warning")
            
        return redirect(url_for("hospital_detail", hospital_id=hospital_id))

    @app.route("/check-availability", methods=["POST"])
    @login_required
    def check_availability():
        """Check if a doctor is free at a specific time and date."""
        if request.is_json:
            data = request.get_json()
            doctor_id = data.get("doctor_id")
            date_str = data.get("date")
            time_slot = data.get("time_slot")
        else:
            doctor_id = request.form.get("doctor_id", type=int)
            date_str = request.form.get("date")
            time_slot = request.form.get("time_slot")

        if not (doctor_id and date_str and time_slot):
            return jsonify({"available": False, "error": "Missing fields"}), 400

        try:
            date = datetime.strptime(date_str, "%Y-%m-%d").date()
        except ValueError:
            return jsonify({"available": False, "error": "Invalid date"}), 400

        # Check if an appointment already exists for this doctor, date, and slot
        existing_appointment = Appointment.query.filter_by(
            doctor_id=doctor_id,
            date=date,
            time_slot=time_slot
        ).first()

        if existing_appointment:
            return jsonify({"available": False})
        
        return jsonify({"available": True})

    @app.route("/doctors")
    @login_required
    def doctors():
        doctors = Doctor.query.all()
        if request.headers.get('Accept') == 'application/json':
            return jsonify({
                "doctors": [{
                    "id": d.id,
                    "name": d.name,
                    "specialization": d.specialization,
                    "fees": d.fees,
                    "available": d.available,
                    "image_filename": d.image_filename,
                    "hospital_name": d.hospital.name if d.hospital else None
                } for d in doctors]
            })
        return send_from_directory(os.path.join(_base_dir, 'frontend', 'dist'), 'index.html')

    @app.route("/api/hospitals_data")
    @login_required
    def api_hospitals_data():
        """Fetch real-time hospital data from OpenStreetMap (Overpass API)."""
        lat = request.args.get("lat")
        lng = request.args.get("lng")
        query_text = request.args.get("q", "").strip()
        
        # If coordinates are provided, search nearby (10km)
        if lat and lng:
            url = "https://overpass-api.de/api/interpreter"
            # Search for specific hospital name if q is provided, else all hospitals
            if query_text:
                # Search by name around the location
                query = f"""
                [out:json];
                (
                  node["amenity"="hospital"]["name"~"{query_text}",i](around:10000, {lat}, {lng});
                  way["amenity"="hospital"]["name"~"{query_text}",i](around:10000, {lat}, {lng});
                  relation["amenity"="hospital"]["name"~"{query_text}",i](around:10000, {lat}, {lng});
                );
                out center;
                """
            else:
                # General nearby search
                query = f"""
                [out:json];
                (
                  node["amenity"="hospital"](around:10000, {lat}, {lng});
                  way["amenity"="hospital"](around:10000, {lat}, {lng});
                  relation["amenity"="hospital"](around:10000, {lat}, {lng});
                );
                out center;
                """
            
            try:
                response = requests.post(url, data={"data": query})
                data = response.json()
                elements = data.get("elements", [])
                hospitals = []
                for item in elements[:15]:
                    tags = item.get("tags", {})
                    latitude = item.get("lat") or item.get("center", {}).get("lat")
                    longitude = item.get("lon") or item.get("center", {}).get("lon")
                    hospitals.append({
                        "name": tags.get("name", "Unknown Hospital"),
                        "vicinity": tags.get("addr:street", "") + " " + tags.get("addr:city", "") or f"Coordinates: {latitude}, {longitude}",
                        "rating": "No rating",
                        "location": {"lat": latitude, "lng": longitude}
                    })
                return jsonify({"hospitals": hospitals, "center": {"lat": float(lat), "lng": float(lng)}})
            except Exception as e:
                return jsonify({"error": str(e)}), 500

        # If no coordinates but search query exists, try geocoding first
        elif query_text:
            try:
                # 1. Try to find a specific hospital by name globally
                url = "https://overpass-api.de/api/interpreter"
                query = f"""
                [out:json];
                (
                  node["amenity"="hospital"]["name"~"{query_text}",i];
                  way["amenity"="hospital"]["name"~"{query_text}",i];
                  relation["amenity"="hospital"]["name"~"{query_text}",i];
                );
                out center 10;
                """
                response = requests.post(url, data={"data": query})
                data = response.json()
                elements = data.get("elements", [])
                
                if elements:
                    hospitals = []
                    first_lat, first_lng = None, None
                    for item in elements:
                        tags = item.get("tags", {})
                        latitude = item.get("lat") or item.get("center", {}).get("lat")
                        longitude = item.get("lon") or item.get("center", {}).get("lon")
                        if first_lat is None:
                            first_lat, first_lng = latitude, longitude
                        hospitals.append({
                            "name": tags.get("name", "Unknown Hospital"),
                            "vicinity": tags.get("addr:street", "") + " " + tags.get("addr:city", "") or f"Coordinates: {latitude}, {longitude}",
                            "rating": "No rating",
                            "location": {"lat": latitude, "lng": longitude}
                        })
                    return jsonify({"hospitals": hospitals, "center": {"lat": first_lat, "lng": first_lng}})
                
                # 2. If no hospital found by name, try searching for the city/area name
                geo_url = f"https://nominatim.openstreetmap.org/search?q={query_text}&format=json&limit=1"
                geo_response = requests.get(geo_url, headers={'User-Agent': 'HMS-App'})
                geo_data = geo_response.json()
                if geo_data:
                    new_lat = geo_data[0].get("lat")
                    new_lng = geo_data[0].get("lon")
                    # Now search hospitals around this new city center
                    query = f"""
                    [out:json];
                    (
                      node["amenity"="hospital"](around:10000, {new_lat}, {new_lng});
                      way["amenity"="hospital"](around:10000, {new_lat}, {new_lng});
                      relation["amenity"="hospital"](around:10000, {new_lat}, {new_lng});
                    );
                    out center 10;
                    """
                    response = requests.post(url, data={"data": query})
                    data = response.json()
                    elements = data.get("elements", [])
                    hospitals = []
                    for item in elements:
                        tags = item.get("tags", {})
                        latitude = item.get("lat") or item.get("center", {}).get("lat")
                        longitude = item.get("lon") or item.get("center", {}).get("lon")
                        hospitals.append({
                            "name": tags.get("name", "Unknown Hospital"),
                            "vicinity": tags.get("addr:street", "") + " " + tags.get("addr:city", "") or f"Coordinates: {latitude}, {longitude}",
                            "rating": "No rating",
                            "location": {"lat": latitude, "lng": longitude}
                        })
                    return jsonify({"hospitals": hospitals, "center": {"lat": float(new_lat), "lng": float(new_lng)}})
                else:
                    return jsonify({"error": f"Could not find hospital or location: {query_text}"}), 404
            except Exception as e:
                return jsonify({"error": str(e)}), 500
        
        return jsonify({"error": "Location coordinates or search query required"}), 400

    # In-memory OTP storage (for production, use Redis or a DB table)
    otp_store = {}

    def send_otp_email(email, otp):
        """Helper to send OTP via email."""
        try:
            print(f"DEBUG: Attempting to send OTP to {email}")
            print(f"DEBUG: Using MAIL_SERVER={app.config.get('MAIL_SERVER')}, MAIL_PORT={app.config.get('MAIL_PORT')}")
            print(f"DEBUG: Using MAIL_USERNAME={app.config.get('MAIL_USERNAME')}")
            msg = Message(
                "Your Vitalis Login OTP",
                sender=app.config.get('MAIL_DEFAULT_SENDER'),
                recipients=[email],
                body=f"Your one-time password for logging into the Vitalis Management System is: {otp}. It is valid for 5 minutes."
            )
            mail.send(msg)
            print("DEBUG: Email sent successfully!")
            return True
        except Exception as e:
            import traceback
            print(f"Error sending email: {e}")
            traceback.print_exc()
            return False

    @app.route("/login/google")
    def google_login():
        """Initiate Google OAuth flow."""
        if not app.config.get('GOOGLE_CLIENT_ID') or not app.config.get('GOOGLE_CLIENT_SECRET'):
            flash("Google Login is not configured. Please set GOOGLE_CLIENT_ID and GOOGLE_CLIENT_SECRET in .env.", "danger")
            return redirect(url_for("login"))
        
        redirect_uri = url_for('google_authorize', _external=True)
        print(f"DEBUG: Google Login initiated. Redirect URI: {redirect_uri}")
        return google.authorize_redirect(redirect_uri)

    @app.route("/login/google/callback")
    def google_authorize():
        """Handle callback from Google OAuth."""
        print(f"DEBUG: Google Callback received. Session: {session.keys()}")
        try:
            token = google.authorize_access_token()
        except Exception as e:
            print(f"DEBUG: OAuth Error: {str(e)}")
            flash(f"OAuth Error: {str(e)}", "danger")
            return redirect(url_for("login"))
            
        user_info = token.get('userinfo')
        
        if not user_info:
            flash("Failed to fetch user info from Google.", "danger")
            return redirect(url_for("login"))
        
        email = user_info.get('email')
        name = user_info.get('name')
        
        # Check if user already exists
        user = User.query.filter_by(email=email).first()
        
        if not user:
            # Create new user if they don't exist (Signup with Google)
            user = User(
                name=name,
                email=email,
                password_hash=generate_password_hash(random.getrandbits(64).to_bytes(8, 'big').hex()) # Random strong password
            )
            db.session.add(user)
            db.session.commit()
            flash(f"Welcome to HMS, {name}! Your account has been created via Google.", "success")
        
        login_user(user)
        return redirect(url_for("index"))

    @app.route("/login", methods=["GET", "POST"])
    def login():
        """Login user with either password or OTP."""
        if current_user.is_authenticated:
            if request.is_json:
                return jsonify({"success": True, "redirect": url_for("index")})
            return redirect(url_for("index"))
        
        if "doctor_id" in session:
            if request.is_json:
                return jsonify({"success": True, "redirect": url_for("doctor_dashboard")})
            return redirect(url_for("doctor_dashboard"))

        if request.method == "POST":
            data = request.get_json(silent=True) if request.is_json else request.form
            login_method = data.get("login_method")
            identifier = (data.get("identifier") or "").strip()

            user = User.query.filter(
                (User.email == identifier) | (User.mobile == identifier)
            ).first()

            if not user:
                if request.is_json:
                    return jsonify({"success": False, "message": "User not found."}), 404
                flash("User not found.", "danger")
                return redirect(url_for("login"))

            if login_method == "otp":
                otp = data.get("otp")
                if not otp:
                    # Logic to send OTP
                    generated_otp = str(random.randint(100000, 999999))
                    target = user.email # Send to registered email
                    
                    otp_store[target] = {
                        "otp": generated_otp,
                        "expiry": datetime.utcnow() + timedelta(minutes=5)
                    }
                    
                    if send_otp_email(target, generated_otp):
                        message = f"OTP has been sent to your registered email: {target}"
                        if request.is_json:
                            return jsonify({"success": True, "message": message, "method": "otp"})
                        flash(message, "info")
                    else:
                        # Fallback for local testing if mail fails
                        print(f"DEBUG: OTP for {identifier} is {generated_otp}")
                        message = f"Could not send email. (Simulated OTP for testing: {generated_otp})"
                        if request.is_json:
                            return jsonify({"success": True, "message": message, "method": "otp", "simulated_otp": generated_otp})
                        flash(message, "warning")
                    
                    return send_from_directory(os.path.join(_base_dir, 'frontend', 'dist'), 'index.html')
                
                # Verify OTP
                stored_data = otp_store.get(user.email)
                if stored_data and stored_data["otp"] == otp and stored_data["expiry"] > datetime.utcnow():
                    login_user(user)
                    otp_store.pop(user.email, None)
                    if request.is_json:
                        return jsonify({"success": True, "redirect": url_for("index")})
                    return redirect(url_for("index"))
                else:
                    if request.is_json:
                        return jsonify({"success": False, "message": "Invalid or expired OTP."}), 401
                    flash("Invalid or expired OTP.", "danger")
                    return send_from_directory(os.path.join(_base_dir, 'frontend', 'dist'), 'index.html')

            else:
                # Password login
                password = data.get("password")
                if user and check_password_hash(user.password_hash, password):
                    login_user(user)
                    if request.is_json:
                        return jsonify({"success": True, "redirect": url_for("index")})
                    return redirect(url_for("index"))
                
                if request.is_json:
                    return jsonify({"success": False, "message": get_translation('messages.login_error')}), 401
                flash(get_translation('messages.login_error'), "danger")

        return send_from_directory(os.path.join(_base_dir, 'frontend', 'dist'), 'index.html')

    @app.route("/signup", methods=["GET", "POST"])
    def signup():
        """Register a new user with mobile number."""
        if current_user.is_authenticated:
            if request.is_json:
                return jsonify({"success": True, "redirect": url_for("index")})
            return redirect(url_for("index"))

        if request.method == "POST":
            data = request.get_json(silent=True) if request.is_json else request.form
            name = (data.get("name") or "").strip()
            email = (data.get("email") or "").strip()
            mobile = (data.get("mobile") or "").strip()
            password = data.get("password")

            if User.query.filter((User.email == email) | (User.mobile == mobile)).first():
                if request.is_json:
                    return jsonify({"success": False, "message": "Email or mobile already registered."}), 400
                flash("Email or mobile already registered.", "warning")
                return redirect(url_for("signup"))

            new_user = User(
                name=name,
                email=email,
                mobile=mobile,
                password_hash=generate_password_hash(password)
            )
            db.session.add(new_user)
            db.session.commit()
            
            if request.is_json:
                return jsonify({"success": True, "message": "Account created! You can now login.", "redirect": url_for("login")})
            
            flash("Account created! You can now login.", "success")
            return redirect(url_for("login"))

        return send_from_directory(os.path.join(_base_dir, 'frontend', 'dist'), 'index.html')

    @app.route("/symptom-checker", methods=["GET", "POST"])
    @login_required
    def symptom_checker():
        """AI-Based Symptom Checker using Gemini."""
        if request.method == "POST":
            symptoms = request.form.get("symptoms", "").strip()
            duration = request.form.get("duration", "").strip()
            severity = request.form.get("severity", "").strip()

            if not symptoms:
                flash("Please enter your symptoms.", "warning")
                return redirect(url_for("symptom_checker"))

            # Constructing a strict JSON prompt for Gemini
            prompt = (
                f"A patient has reported: Symptoms: {symptoms}, Duration: {duration}, Severity: {severity}.\n\n"
                "Provide a response ONLY in JSON format with exactly these keys:\n"
                "{\n"
                '  "conditions": ["Condition 1", "Condition 2"],\n'
                '  "urgency": "Low/Medium/High",\n'
                '  "advice": ["Point 1", "Point 2"],\n'
                '  "doctor_type": "Specialist Type",\n'
                '  "disclaimer": "One sentence disclaimer"\n'
                "}\n"
                "Do not include any other text before or after the JSON."
            )

            result_text = generate_gemini_response(prompt)
            
            # Try to parse the JSON response
            import json
            try:
                # Remove any markdown code block backticks if Gemini adds them
                cleaned_json = result_text.strip().replace("```json", "").replace("```", "").strip()
                result_data = json.loads(cleaned_json)
            except Exception as e:
                print(f"JSON Parsing Error: {e}")
                # Fallback if AI fails to return valid JSON
                result_data = {
                    "conditions": ["Unable to determine"],
                    "urgency": "N/A",
                    "advice": ["Please consult a doctor directly."],
                    "doctor_type": "General Physician",
                    "disclaimer": "AI response was not in expected format."
                }
            
            return send_from_directory(os.path.join(_base_dir, 'frontend', 'dist'), 'index.html')

        return send_from_directory(os.path.join(_base_dir, 'frontend', 'dist'), 'index.html')

    @app.route("/api/symptom-checker", methods=["POST"])
    @login_required
    def api_symptom_checker():
        """API endpoint for AI-Based Symptom Checker using Gemini."""
        data = request.get_json(silent=True) or {}
        symptoms = data.get("symptoms", "").strip()
        duration = data.get("duration", "").strip()
        severity = data.get("severity", "").strip()

        if not symptoms:
            return jsonify({"error": "Please enter your symptoms."}), 400

        # Constructing a strict JSON prompt for Gemini
        prompt = (
            f"A patient has reported: Symptoms: {symptoms}, Duration: {duration}, Severity: {severity}.\n\n"
            "Provide a response ONLY in JSON format with exactly these keys:\n"
            "{\n"
            '  "conditions": ["Condition 1", "Condition 2"],\n'
            '  "urgency": "Low/Medium/High",\n'
            '  "urgency_note": "A short explanation for the urgency level",\n'
            '  "recommendations": "A few sentences of advice and next steps",\n'
            '  "doctor_type": "Specialist Type",\n'
            '  "disclaimer": "One sentence disclaimer"\n'
            "}\n"
            "Do not include any other text before or after the JSON."
        )

        result_text = generate_gemini_response(prompt)
        
        # Try to parse the JSON response
        import json
        try:
            # Remove any markdown code block backticks if Gemini adds them
            cleaned_json = result_text.strip().replace("```json", "").replace("```", "").strip()
            result_data = json.loads(cleaned_json)
        except Exception as e:
            print(f"JSON Parsing Error: {e}")
            # Fallback if AI fails to return valid JSON
            result_data = {
                "conditions": ["Unable to determine"],
                "urgency": "N/A",
                "urgency_note": "Could not analyze urgency.",
                "recommendations": "Please consult a doctor directly for professional medical advice.",
                "doctor_type": "General Physician",
                "disclaimer": "AI response was not in expected format."
            }
        
        return jsonify(result_data)

    @app.route("/logout")
    def logout():
        # Clear Flask-Login session (Patient/Admin)
        if current_user.is_authenticated:
            logout_user()
        # Clear Doctor session if any
        session.pop("doctor_id", None)
        session.pop("doctor_name", None)
        
        if request.headers.get('Accept') == 'application/json' or request.is_json:
            return jsonify({"success": True, "message": get_translation('messages.logout_success')})
            
        flash(get_translation('messages.logout_success'), "info")
        return redirect(url_for("index"))

    @app.route("/book", methods=["GET", "POST"])
    @login_required
    def book():
        doctors = Doctor.query.all()
        selected_doctor_id = request.args.get("doctor_id", type=int)
        today_date = datetime.utcnow().strftime('%Y-%m-%d')

        if request.method == "POST":
            if request.is_json:
                data = request.get_json()
                patient_name = data.get("patient_name", "").strip()
                email = data.get("email", "").strip()
                phone = data.get("phone", "").strip()
                doctor_id = data.get("doctor_id")
                date_str = data.get("date")
                time_slot = data.get("time_slot")
                message = data.get("message", "").strip()
            else:
                patient_name = request.form.get("patient_name", "").strip()
                email = request.form.get("email", "").strip()
                phone = request.form.get("phone", "").strip()
                doctor_id = request.form.get("doctor_id")
                date_str = request.form.get("date")
                time_slot = request.form.get("time_slot")
                message = request.form.get("message", "").strip()

            if not (patient_name and email and phone and doctor_id and date_str and time_slot):
                if request.is_json or request.headers.get('Accept') == 'application/json':
                    return jsonify({"success": False, "message": "Please fill in all required fields including the time slot."}), 400
                flash("Please fill in all required fields including the time slot.", "danger")
                return redirect(url_for("book"))

            try:
                date = datetime.strptime(date_str, "%Y-%m-%d").date()
            except ValueError:
                if request.is_json or request.headers.get('Accept') == 'application/json':
                    return jsonify({"success": False, "message": "Invalid date format."}), 400
                flash("Invalid date format.", "danger")
                return redirect(url_for("book"))

            # Check availability one last time
            is_booked = Appointment.query.filter_by(
                doctor_id=int(doctor_id),
                date=date,
                time_slot=time_slot
            ).first()

            if is_booked:
                if request.is_json or request.headers.get('Accept') == 'application/json':
                    return jsonify({"success": False, "message": "This time slot is already booked for this doctor. Please choose another slot."}), 400
                flash("This time slot is already booked for this doctor. Please choose another slot.", "danger")
                return redirect(url_for("book"))

            appointment = Appointment(
                patient_name=patient_name,
                email=email,
                phone=phone,
                doctor_id=int(doctor_id),
                user_id=current_user.id,
                date=date,
                time_slot=time_slot,
                message=message,
            )
            db.session.add(appointment)
            db.session.commit()

            # Real-time Notifications with enhanced error checking
            from notification_service import create_notification
            try:
                doctor_obj = Doctor.query.get(int(doctor_id))
                if doctor_obj:
                    print(f"DEBUG: Triggering notification for Doctor: {doctor_obj.name} (ID: {doctor_id})")
                    create_notification(doctor_id, f"New Appointment: {patient_name} for {date.strftime('%d %b %Y')} at {time_slot}", "doctor")
                else:
                    print(f"DEBUG: ALERT - Doctor ID {doctor_id} not found in database!")
                
                # Determine the role of the person who booked the appointment
                booker_role = "admin" if current_user.is_admin else "patient"
                
                print(f"DEBUG: Triggering notification for {booker_role.capitalize()}: {current_user.name} (ID: {current_user.id})")
                create_notification(current_user.id, f"Appointment booked with Dr. {doctor_obj.name if doctor_obj else 'Unknown'} for {date.strftime('%d %B %Y')}", booker_role)
            except Exception as e:
                print(f"DEBUG: Notification Trigger Error: {str(e)}")

            # Try to send confirmation email (non-blocking for user)
            try:
                print(f"DEBUG: Attempting to send confirmation email to {email}")
                if current_app.config.get("MAIL_USERNAME") and current_app.config.get("MAIL_SERVER"):
                    doctor_obj = Doctor.query.get(int(doctor_id))
                    subject = "CityCare Hospital - Appointment Confirmation"
                    body = (
                        f"Dear {patient_name},\n\n"
                        f"Your appointment has been booked successfully.\n\n"
                        f"Date: {date.strftime('%d %B %Y')}\n"
                        f"Doctor: {doctor_obj.name if doctor_obj else 'Assigned Doctor'}\n"
                        f"Specialization: {doctor_obj.specialization if doctor_obj else '-'}\n"
                        f"Phone: {phone}\n\n"
                        f"Thank you for choosing CityCare Hospital.\n"
                        f"This is an automated message, please do not reply."
                    )
                    msg = Message(
                        subject=subject,
                        recipients=[email],
                        body=body,
                        sender=current_app.config.get("MAIL_DEFAULT_SENDER")
                    )
                    mail.send(msg)
                    print("DEBUG: Confirmation email sent successfully!")
                else:
                    print("DEBUG: Mail server or username not configured. Skipping email.")
            except Exception as e:
                print(f"DEBUG: Error sending confirmation email: {e}")
                # Do not break booking flow if mail fails
                if current_app.debug:
                    current_app.logger.warning("Failed to send confirmation email", exc_info=True)

            if request.is_json or request.headers.get('Accept') == 'application/json':
                return jsonify({"success": True, "message": get_translation('messages.appointment_success')})
            flash(get_translation('messages.appointment_success'), "success")
            return redirect(url_for("booking_details"))

        if request.headers.get('Accept') == 'application/json':
            return jsonify({
                "doctors": [{
                    "id": d.id,
                    "name": d.name,
                    "specialization": d.specialization
                } for d in doctors],
                "selected_doctor_id": selected_doctor_id,
                "current_user": {
                    "name": current_user.name,
                    "email": current_user.email
                },
                "today_date": today_date
            })

        return send_from_directory(os.path.join(_base_dir, 'frontend', 'dist'), 'index.html')

    @app.route("/doctor/<int:doctor_id>")
    def doctor_profile(doctor_id):
        """Show full doctor profile based on the UI design."""
        doctor = Doctor.query.get_or_404(doctor_id)
        # Mocking some services for the price list
        services = [
            {"name": "Orthopedic consultation", "price": doctor.fees},
            {"name": "Delivery blocks", "price": doctor.fees - 100 if doctor.fees > 100 else doctor.fees},
            {"name": "Ultrasound injection", "price": doctor.fees - 100 if doctor.fees > 100 else doctor.fees}
        ]
        
        if request.headers.get('Accept') == 'application/json':
            return jsonify({
                "doctor": {
                    "id": doctor.id,
                    "name": doctor.name,
                    "specialization": doctor.specialization,
                    "experience": doctor.experience,
                    "recommendation_rate": doctor.recommendation_rate,
                    "available": doctor.available,
                    "image_filename": doctor.image_filename,
                    "bio": doctor.bio,
                    "fees": doctor.fees,
                    "hospital": {
                        "name": doctor.hospital.name if doctor.hospital else None,
                        "location": doctor.hospital.location if doctor.hospital else None
                    }
                },
                "services": services
            })
            
        return send_from_directory(os.path.join(_base_dir, 'frontend', 'dist'), 'index.html')

    @app.route("/doctor/signup", methods=["GET", "POST"])
    def doctor_signup():
        """Public route for doctor self-registration."""
        hospitals = Hospital.query.filter_by(is_approved=True).all()
        
        if request.method == "POST":
            if request.is_json:
                data = request.get_json()
                name = data.get("name")
                email = data.get("email")
                phone = data.get("phone")
                password = data.get("password")
                specialization = data.get("specialization")
                hospital_id = int(data.get("hospital_id")) if data.get("hospital_id") else None
                fees = int(data.get("fees")) if data.get("fees") else 500
                experience = int(data.get("experience")) if data.get("experience") else 0
                timings = data.get("timings")
                bio = data.get("bio")
            else:
                name = request.form.get("name")
                email = request.form.get("email")
                phone = request.form.get("phone")
                password = request.form.get("password")
                specialization = request.form.get("specialization")
                hospital_id = request.form.get("hospital_id", type=int)
                fees = request.form.get("fees", type=int, default=500)
                experience = request.form.get("experience", type=int, default=0)
                timings = request.form.get("timings")
                bio = request.form.get("bio")
            
            # Handle Doctor Image Upload
            image_file = request.files.get("doctor_image")
            filename = None
            if image_file and image_file.filename:
                filename = "doc_" + secure_filename(image_file.filename)
                upload_path = os.path.join(current_app.root_path, 'static', 'image', filename)
                image_file.save(upload_path)

            # Check if JSON is requested
            wants_json = request.is_json or (request.headers.get('Accept') and 'application/json' in request.headers.get('Accept'))

            if not (name and email and password and specialization and hospital_id):
                message = "All required fields must be filled."
                if wants_json:
                    return jsonify({"success": False, "message": message}), 400
                flash(message, "warning")
                return send_from_directory(os.path.join(_base_dir, 'frontend', 'dist'), 'index.html')

            if Doctor.query.filter((Doctor.email == email) | (Doctor.phone == phone)).first():
                message = "Email or Phone already registered."
                if wants_json:
                    return jsonify({"success": False, "message": message}), 400
                flash(message, "warning")
                return send_from_directory(os.path.join(_base_dir, 'frontend', 'dist'), 'index.html')

            try:
                new_doctor = Doctor(
                    name=name,
                    email=email,
                    phone=phone,
                    password_hash=generate_password_hash(password),
                    specialization=specialization,
                    hospital_id=hospital_id,
                    fees=fees,
                    experience=experience,
                    timings=timings,
                    bio=bio,
                    image_filename=filename,
                    available=True
                )
                db.session.add(new_doctor)
                db.session.commit()
                
                # Real-time Notification for Hospital
                from notification_service import create_notification
                create_notification(hospital_id, f"New Doctor Application: Dr. {name}", "hospital")
                
                message = "Registration successful! You can now login."
                if wants_json:
                    return jsonify({"success": True, "message": message})
                flash(message, "success")
                return redirect(url_for("doctor_login"))
            except Exception as e:
                db.session.rollback()
                message = f"Error during registration: {str(e)}"
                if wants_json:
                    return jsonify({"success": False, "message": message}), 500
                flash(message, "danger")
                return send_from_directory(os.path.join(_base_dir, 'frontend', 'dist'), 'index.html')

        if request.headers.get('Accept') and 'application/json' in request.headers.get('Accept'):
            return jsonify({
                "hospitals": [{
                    "id": h.id,
                    "name": h.name
                } for h in hospitals]
            })
        return send_from_directory(os.path.join(_base_dir, 'frontend', 'dist'), 'index.html')

    @app.route("/doctor/login", methods=["GET", "POST"])
    def doctor_login():
        """Doctor login using Email/Phone and Password, accessed from hospital panel."""
        # More robust JSON detection
        wants_json = (
            request.is_json or 
            (request.headers.get('Accept') and 'application/json' in request.headers.get('Accept')) or
            (request.headers.get('Content-Type') and 'application/json' in request.headers.get('Content-Type'))
        )
        
        if "doctor_id" in session:
            if wants_json:
                return jsonify({"success": True, "message": "Already logged in as doctor."})
            return redirect(url_for("doctor_dashboard"))
        
        if current_user.is_authenticated:
            if wants_json:
                return jsonify({"success": False, "message": "Please logout from patient account first."}), 400
            return redirect(url_for("index"))
            
        if request.method == "POST":
            data = None
            if request.is_json:
                data = request.get_json(silent=True)
            
            if data:
                login_id = (data.get("login_id") or "").strip()
                password = data.get("password")
            else:
                login_id = (request.form.get("login_id") or "").strip()
                password = request.form.get("password")
            
            if not login_id or not password:
                message = "Login ID and password are required."
                if wants_json:
                    return jsonify({"success": False, "message": message}), 400
                flash(message, "warning")
                return send_from_directory(os.path.join(_base_dir, 'frontend', 'dist'), 'index.html')

            doctor = Doctor.query.filter((Doctor.email == login_id) | (Doctor.phone == login_id)).first()
            
            if doctor:
                if doctor.password_hash and check_password_hash(doctor.password_hash, password):
                    session["doctor_id"] = doctor.id
                    session["doctor_name"] = doctor.name
                    message = f"Welcome back, Dr. {doctor.name}!"
                    if wants_json:
                        return jsonify({"success": True, "message": message})
                    flash(message, "success")
                    return redirect(url_for("doctor_dashboard"))
                else:
                    message = "Invalid password or account not setup for login."
                    if wants_json:
                        return jsonify({"success": False, "message": message}), 401
                    flash(message, "danger")
            else:
                message = "Doctor not found."
                if wants_json:
                    return jsonify({"success": False, "message": message}), 404
                flash(message, "danger")
                
        return send_from_directory(os.path.join(_base_dir, 'frontend', 'dist'), 'index.html')

    @app.route("/doctor/dashboard")
    def doctor_dashboard():
        """Independent doctor dashboard for appointment management."""
        doctor_id = session.get("doctor_id")
        if not doctor_id:
            flash("Please login first.", "warning")
            return redirect(url_for("doctor_login"))
            
        doctor = Doctor.query.get(doctor_id)
        appointments = Appointment.query.filter_by(doctor_id=doctor_id).order_by(Appointment.date.desc()).all()
        
        stats = {
            "total": len(appointments),
            "pending": sum(1 for a in appointments if a.status == "Booked"),
            "completed": sum(1 for a in appointments if a.status == "Completed"),
            "cancelled": sum(1 for a in appointments if a.status == "Cancelled")
        }
        
        if request.headers.get('Accept') == 'application/json':
            return jsonify({
                "doctor": {
                    "id": doctor.id,
                    "name": doctor.name,
                    "specialization": doctor.specialization,
                    "image_filename": doctor.image_filename
                },
                "appointments": [{
                    "id": a.id,
                    "patient_name": a.patient_name,
                    "date": a.date.strftime('%d %b %Y'),
                    "time_slot": a.time_slot,
                    "status": a.status,
                    "phone": a.phone
                } for a in appointments],
                "stats": stats
            })
            
        return send_from_directory(os.path.join(_base_dir, 'frontend', 'dist'), 'index.html')

    @app.route("/doctor/appointment-action/<int:appt_id>/<string:action>", methods=["POST"])
    def doctor_appointment_action(appt_id, action):
        """Mark appointment status from doctor dashboard."""
        if not session.get("doctor_id"):
            return jsonify({"error": "Unauthorized"}), 401
            
        appt = Appointment.query.get_or_404(appt_id)
        if action == "complete":
            appt.status = "Completed"
        elif action == "cancel":
            appt.status = "Cancelled"
            
        db.session.commit()
        
        # Real-time Notification for Patient
        from notification_service import create_notification
        create_notification(appt.user_id, f"Appointment status updated to {appt.status} by Dr. {session.get('doctor_name')}", "patient")
        
        if request.headers.get('Accept') == 'application/json' or request.is_json:
            return jsonify({"success": True, "message": f"Appointment marked as {action}."})
            
        flash(f"Appointment marked as {action}.", "success")
        return redirect(url_for("doctor_dashboard"))

    @app.route("/doctor/logout")
    def doctor_logout():
        # Clear Doctor session
        session.pop("doctor_id", None)
        session.pop("doctor_name", None)
        # Also clear Flask-Login session if any (Patient/Admin)
        logout_user()
        
        if request.headers.get('Accept') == 'application/json' or request.is_json:
            return jsonify({"success": True, "message": get_translation('messages.logout_success')})
            
        flash(get_translation('messages.logout_success'), "info")
        return redirect(url_for("index"))

    @app.route("/booking-details")
    @login_required
    def booking_details():
        appointments = (
            Appointment.query.filter_by(user_id=current_user.id)
            .order_by(Appointment.date.asc())
            .all()
        )
        if request.headers.get('Accept') == 'application/json':
            return jsonify({
                "appointments": [{
                    "id": a.id,
                    "date": a.date.strftime('%d %b %Y'),
                    "time_slot": a.time_slot,
                    "doctor_name": a.doctor.name,
                    "specialization": a.doctor.specialization,
                    "patient_name": a.patient_name,
                    "email": a.email,
                    "phone": a.phone,
                    "status": a.status,
                    "message": a.message
                } for a in appointments]
            })
        return send_from_directory(os.path.join(_base_dir, 'frontend', 'dist'), 'index.html')

    @app.route("/dashboard")
    @login_required
    def dashboard():
        """User dashboard showing quick overview of their activity."""
        today = datetime.utcnow().date()
        user_appointments = (
            Appointment.query.filter_by(user_id=current_user.id)
            .order_by(Appointment.date.asc())
            .all()
        )

        upcoming = [a for a in user_appointments if a.date >= today and a.status == "Booked"]
        past = [a for a in user_appointments if a.date < today]

        next_appointment = upcoming[0] if upcoming else None

        stats = {
            "total": len(user_appointments),
            "upcoming": len(upcoming),
            "past": len(past),
            "cancelled": sum(1 for a in user_appointments if a.status == "Cancelled"),
        }

        if request.headers.get('Accept') == 'application/json':
            return jsonify({
                "stats": stats,
                "user_name": current_user.name,
                "next_appointment": {
                    "id": next_appointment.id,
                    "date": next_appointment.date.strftime('%d %B %Y'),
                    "time_slot": next_appointment.time_slot,
                    "doctor_name": next_appointment.doctor.name,
                    "specialization": next_appointment.doctor.specialization
                } if next_appointment else None,
                "recent_appointments": [{
                    "id": a.id,
                    "date": a.date.strftime('%d %b %Y'),
                    "status": a.status,
                    "doctor_name": a.doctor.name
                } for a in user_appointments[:5]]
            })

        return send_from_directory(os.path.join(_base_dir, 'frontend', 'dist'), 'index.html')

    @app.route("/admin")
    @admin_required
    def admin_dashboard():
        """Admin dashboard: overall hospital stats and doctor management."""
        today = datetime.utcnow().date()

        all_appointments = Appointment.query.order_by(Appointment.date.desc()).all()
        total = len(all_appointments)
        today_count = sum(1 for a in all_appointments if a.date == today)
        upcoming = sum(1 for a in all_appointments if a.date > today and a.status == "Booked")
        cancelled = sum(1 for a in all_appointments if a.status == "Cancelled")

        recent = all_appointments[:10]
        doctors = Doctor.query.all()
        hospitals = Hospital.query.filter_by(is_approved=True).all()
        pending_hospitals = Hospital.query.filter_by(is_approved=False).order_by(Hospital.registration_date.desc()).all()

        if request.headers.get('Accept') == 'application/json':
            return jsonify({
                "stats": {
                    "total": total,
                    "today": today_count,
                    "upcoming": upcoming,
                    "cancelled": cancelled,
                },
                "recent_appointments": [{
                    "id": a.id,
                    "date": a.date.strftime('%d %b %Y'),
                    "time_slot": a.time_slot,
                    "doctor_name": a.doctor.name,
                    "patient_name": a.patient_name,
                    "status": a.status
                } for a in recent],
                "doctors": [{
                    "id": d.id,
                    "name": d.name,
                    "specialization": d.specialization,
                    "hospital": d.hospital.name if d.hospital else "No Hospital"
                } for d in doctors],
                "hospitals": [{
                    "id": h.id,
                    "name": h.name,
                    "location": h.location,
                    "license_number": h.license_number
                } for h in hospitals],
                "pending_hospitals": [{
                    "id": h.id,
                    "name": h.name,
                    "location": h.location,
                    "license_number": h.license_number,
                    "phone": h.phone,
                    "registration_date": h.registration_date.strftime('%d %b %Y')
                } for h in pending_hospitals]
            })

        return send_from_directory(os.path.join(_base_dir, 'frontend', 'dist'), 'index.html')

    @app.route("/register-hospital", methods=["GET", "POST"])
    def register_hospital():
        """Public route for hospital registration."""
        if request.method == "POST":
            if request.is_json:
                data = request.get_json()
                name = data.get("name")
                location = data.get("location")
                phone = data.get("phone")
                facilities = data.get("facilities")
                license_number = data.get("license_number")
                description = data.get("description")
                # For JSON requests, images would ideally be sent as base64 or via multipart/form-data
                # If multipart/form-data is used with axios, request.form will be populated
            else:
                name = request.form.get("name")
                location = request.form.get("location")
                phone = request.form.get("phone")
                facilities = request.form.get("facilities")
                license_number = request.form.get("license_number")
                description = request.form.get("description")

            # Handle File Uploads (Works for both form submission and multipart axios)
            license_image = request.files.get("license_image")
            hospital_imgs = request.files.getlist("hospital_images")

            license_filename = None
            if license_image and license_image.filename:
                license_filename = "license_" + secure_filename(license_image.filename)
                license_image.save(os.path.join(current_app.root_path, 'static', 'image', license_filename))

            hospital_filenames = []
            for img in hospital_imgs:
                if img and img.filename:
                    fname = "hosp_" + secure_filename(img.filename)
                    img.save(os.path.join(current_app.root_path, 'static', 'image', fname))
                    hospital_filenames.append(fname)

            if name and location and license_number:
                try:
                    new_hospital = Hospital(
                        name=name,
                        location=location,
                        phone=phone,
                        facilities=facilities,
                        license_number=license_number,
                        license_image=license_filename,
                        hospital_images=",".join(hospital_filenames),
                        description=description,
                        is_approved=False
                    )
                    db.session.add(new_hospital)
                    db.session.commit()
                    
                    # Real-time Notification for Admins
                    from notification_service import create_notification
                    admins = User.query.filter_by(is_admin=True).all()
                    for admin in admins:
                        create_notification(admin.id, f"New Hospital Registration: {name}", "admin")
                    
                    if request.is_json or request.headers.get('Accept') == 'application/json':
                        return jsonify({"success": True, "message": "Registration submitted!", "license_number": license_number})
                        
                    flash("Registration submitted! Please wait for admin approval.", "success")
                    return redirect(url_for("hospital_status", license_number=license_number))
                except Exception as e:
                    db.session.rollback()
                    if request.is_json or request.headers.get('Accept') == 'application/json':
                        return jsonify({"success": False, "message": str(e)}), 500
                    flash(f"Error: {str(e)}", "danger")
            else:
                if request.is_json or request.headers.get('Accept') == 'application/json':
                    return jsonify({"success": False, "message": "Name, Location, and License Number are required."}), 400
                flash("Name, Location, and License Number are required.", "warning")

        return send_from_directory(os.path.join(_base_dir, 'frontend', 'dist'), 'index.html')

    @app.route("/hospital-status/<license_number>")
    def hospital_status(license_number):
        """Page to check hospital registration status and manage doctors if approved."""
        hospital = Hospital.query.filter_by(license_number=license_number).first_or_404()
        
        if request.headers.get('Accept') == 'application/json' or request.is_json:
            doctors_list = []
            appointments_list = []
            if hospital.is_approved:
                doctors = Doctor.query.filter_by(hospital_id=hospital.id).all()
                doctors_list = [{
                    "id": d.id,
                    "name": d.name,
                    "specialization": d.specialization,
                    "fees": d.fees,
                    "available": d.available,
                    "timings": d.timings,
                    "experience": d.experience,
                    "recommendation_rate": d.recommendation_rate,
                    "bio": d.bio,
                    "image_filename": d.image_filename
                } for d in doctors]
                
                doctor_ids = [d.id for d in doctors]
                if doctor_ids:
                    appointments = Appointment.query.filter(Appointment.doctor_id.in_(doctor_ids)).order_by(Appointment.date.desc()).all()
                    appointments_list = [{
                        "id": a.id,
                        "patient_name": a.patient_name,
                        "phone": a.phone,
                        "doctor_name": a.doctor.name,
                        "date": a.date.strftime('%d %b %Y'),
                        "time_slot": a.time_slot,
                        "status": a.status
                    } for a in appointments]

            return jsonify({
                "id": hospital.id,
                "name": hospital.name,
                "location": hospital.location,
                "facilities": hospital.facilities,
                "description": hospital.description,
                "license_number": hospital.license_number,
                "license_image": hospital.license_image,
                "rating": hospital.rating,
                "is_approved": hospital.is_approved,
                "doctors": doctors_list,
                "appointments": appointments_list
            })

        return send_from_directory(os.path.join(_base_dir, 'frontend', 'dist'), 'index.html')

    @app.route("/hospital/add-doctor/<int:hospital_id>", methods=["POST"])
    def hospital_add_doctor(hospital_id):
        """Add a doctor to a specific hospital (Hospital dashboard)."""
        hospital = Hospital.query.get_or_404(hospital_id)
        
        if not hospital.is_approved:
            if request.headers.get('Accept') == 'application/json' or request.is_json:
                return jsonify({"success": False, "message": "Only approved hospitals can manage doctors."}), 403
            flash("Only approved hospitals can manage doctors.", "danger")
            return redirect(url_for("hospital_status", license_number=hospital.license_number))

        if request.headers.get('Accept') == 'application/json' or request.is_json:
            data = request.form # For multipart/form-data with axios
            name = data.get("name")
            specialization = data.get("specialization")
            fees = int(data.get("fees", 500))
            available = data.get("available") == "true" or data.get("available") == "on"
            timings = data.get("timings")
            experience = int(data.get("experience", 0))
            recommendation_rate = int(data.get("recommendation_rate", 85))
            bio = data.get("bio")
        else:
            name = request.form.get("name")
            specialization = request.form.get("specialization")
            fees = request.form.get("fees", type=int, default=500)
            available = request.form.get("available") == "on"
            timings = request.form.get("timings")
            experience = request.form.get("experience", type=int, default=0)
            recommendation_rate = request.form.get("recommendation_rate", type=int, default=85)
            bio = request.form.get("bio")
        
        # Handle Doctor Image Upload
        image_file = request.files.get("doctor_image")
        filename = None
        if image_file and image_file.filename:
            filename = "doc_" + secure_filename(image_file.filename)
            upload_path = os.path.join(current_app.root_path, 'static', 'image', filename)
            image_file.save(upload_path)

        if name and specialization:
            try:
                new_doctor = Doctor(
                    name=name,
                    specialization=specialization,
                    fees=fees,
                    available=available,
                    timings=timings,
                    experience=experience,
                    recommendation_rate=recommendation_rate,
                    bio=bio,
                    image_filename=filename,
                    hospital_id=hospital_id
                )
                db.session.add(new_doctor)
                db.session.commit()
                
                if request.headers.get('Accept') == 'application/json' or request.is_json:
                    return jsonify({"success": True, "message": f"Doctor '{name}' added successfully!"})
                
                flash(f"Doctor '{name}' added successfully!", "success")
            except Exception as e:
                db.session.rollback()
                if request.headers.get('Accept') == 'application/json' or request.is_json:
                    return jsonify({"success": False, "message": str(e)}), 500
                flash(f"Error adding doctor: {str(e)}", "danger")
        else:
            if request.headers.get('Accept') == 'application/json' or request.is_json:
                return jsonify({"success": False, "message": "Name and specialization are required."}), 400
            flash("Name and specialization are required.", "warning")

        return redirect(url_for("hospital_status", license_number=hospital.license_number))

    @app.route("/hospital/edit-doctor/<int:doctor_id>", methods=["POST"])
    def hospital_edit_doctor(doctor_id):
        """Update doctor details."""
        doctor = Doctor.query.get_or_404(doctor_id)
        hospital = Hospital.query.get(doctor.hospital_id)

        if not hospital or not hospital.is_approved:
            if request.headers.get('Accept') == 'application/json' or request.is_json:
                return jsonify({"success": False, "message": "Unauthorized access."}), 403
            flash("Unauthorized access.", "danger")
            return redirect(url_for("index"))

        if request.headers.get('Accept') == 'application/json' or request.is_json:
            data = request.form # For multipart/form-data
            name = data.get("name")
            specialization = data.get("specialization")
            fees = int(data.get("fees")) if data.get("fees") else None
            available = data.get("available") == "true" or data.get("available") == "on"
            timings = data.get("timings")
            experience = int(data.get("experience")) if data.get("experience") else None
            recommendation_rate = int(data.get("recommendation_rate")) if data.get("recommendation_rate") else None
            bio = data.get("bio")
        else:
            name = request.form.get("name")
            specialization = request.form.get("specialization")
            fees = request.form.get("fees", type=int)
            available = request.form.get("available") == "on"
            timings = request.form.get("timings")
            experience = request.form.get("experience", type=int)
            recommendation_rate = request.form.get("recommendation_rate", type=int)
            bio = request.form.get("bio")

        # Handle Image Update
        image_file = request.files.get("doctor_image")
        if image_file and image_file.filename:
            filename = "doc_" + secure_filename(image_file.filename)
            upload_path = os.path.join(current_app.root_path, 'static', 'image', filename)
            image_file.save(upload_path)
            doctor.image_filename = filename

        if name and specialization:
            try:
                doctor.name = name
                doctor.specialization = specialization
                doctor.fees = fees if fees is not None else doctor.fees
                doctor.available = available
                doctor.timings = timings
                doctor.experience = experience if experience is not None else doctor.experience
                doctor.recommendation_rate = recommendation_rate if recommendation_rate is not None else doctor.recommendation_rate
                doctor.bio = bio
                db.session.commit()
                
                if request.headers.get('Accept') == 'application/json' or request.is_json:
                    return jsonify({"success": True, "message": f"Doctor '{name}' updated successfully!"})
                
                flash(f"Doctor '{name}' updated successfully!", "success")
            except Exception as e:
                db.session.rollback()
                if request.headers.get('Accept') == 'application/json' or request.is_json:
                    return jsonify({"success": False, "message": str(e)}), 500
                flash(f"Error updating doctor: {str(e)}", "danger")
        else:
            if request.headers.get('Accept') == 'application/json' or request.is_json:
                return jsonify({"success": False, "message": "Name and specialization are required."}), 400
            flash("Name and specialization are required.", "warning")

        return redirect(url_for("hospital_status", license_number=hospital.license_number))

    @app.route("/hospital/delete-doctor/<int:doctor_id>", methods=["POST"])
    def hospital_delete_doctor(doctor_id):
        """Remove a doctor from the hospital."""
        doctor = Doctor.query.get_or_404(doctor_id)
        hospital = Hospital.query.get(doctor.hospital_id)

        if not hospital or not hospital.is_approved:
            if request.headers.get('Accept') == 'application/json' or request.is_json:
                return jsonify({"success": False, "message": "Unauthorized access."}), 403
            flash("Unauthorized access.", "danger")
            return redirect(url_for("index"))

        try:
            name = doctor.name
            db.session.delete(doctor)
            db.session.commit()
            
            if request.headers.get('Accept') == 'application/json' or request.is_json:
                return jsonify({"success": True, "message": f"Doctor '{name}' removed successfully."})
            
            flash("Doctor removed successfully.", "success")
        except Exception as e:
            db.session.rollback()
            if request.headers.get('Accept') == 'application/json' or request.is_json:
                return jsonify({"success": False, "message": str(e)}), 500
            flash(f"Error deleting doctor: {str(e)}", "danger")

        return redirect(url_for("hospital_status", license_number=hospital.license_number))

    @app.route("/admin/approve_hospital/<int:hospital_id>", methods=["POST"])
    @admin_required
    def admin_approve_hospital(hospital_id):
        """Approve a pending hospital."""
        hospital = Hospital.query.get_or_404(hospital_id)
        hospital.is_approved = True
        db.session.commit()
        
        # Real-time Notification for Hospital
        from notification_service import create_notification
        create_notification(hospital.id, f"Your hospital '{hospital.name}' has been approved by Admin!", "hospital")
        
        message = f"Hospital '{hospital.name}' has been approved!"
        if request.headers.get('Accept') == 'application/json':
            return jsonify({"success": True, "message": message})
            
        flash(message, "success")
        return redirect(url_for("admin_dashboard"))

    @app.route("/admin/reject_hospital/<int:hospital_id>", methods=["POST"])
    @admin_required
    def admin_reject_hospital(hospital_id):
        """Reject/Delete a pending hospital."""
        hospital = Hospital.query.get_or_404(hospital_id)
        db.session.delete(hospital)
        db.session.commit()
        
        message = "Registration rejected and removed."
        if request.headers.get('Accept') == 'application/json':
            return jsonify({"success": True, "message": message})
            
        flash(message, "info")
        return redirect(url_for("admin_dashboard"))

    @app.route("/admin/add_hospital", methods=["POST"])
    @admin_required
    def admin_add_hospital():
        """Add a new hospital (Admin only)."""
        name = request.form.get("name")
        location = request.form.get("location")
        rating = request.form.get("rating", type=float)
        description = request.form.get("description")
        phone = request.form.get("phone")
        facilities = request.form.get("facilities")
        
        # Handle Image Upload
        image_file = request.files.get("image")
        filename = None
        if image_file and image_file.filename:
            filename = secure_filename(image_file.filename)
            upload_path = os.path.join(current_app.root_path, 'static', 'image', filename)
            # Ensure the directory exists
            os.makedirs(os.path.dirname(upload_path), exist_ok=True)
            image_file.save(upload_path)

        if name and location:
            try:
                new_hospital = Hospital(
                    name=name,
                    location=location,
                    rating=rating if rating else 0.0,
                    description=description,
                    phone=phone,
                    facilities=facilities,
                    image_filename=filename
                )
                db.session.add(new_hospital)
                db.session.commit()
                
                message = f"Hospital '{name}' added successfully!"
                if request.headers.get('Accept') == 'application/json' or request.is_json:
                    return jsonify({"success": True, "message": message})
                    
                flash(message, "success")
            except Exception as e:
                db.session.rollback()
                current_app.logger.error(f"Error adding hospital: {e}")
                
                if request.headers.get('Accept') == 'application/json' or request.is_json:
                    return jsonify({"success": False, "message": str(e)}), 500
                    
                flash(f"Error adding hospital: {str(e)}", "danger")
        else:
            message = "Name and Location are required."
            if request.headers.get('Accept') == 'application/json' or request.is_json:
                return jsonify({"success": False, "message": message}), 400
                
            flash(message, "danger")

        return redirect(url_for("admin_dashboard"))

    @app.route("/admin/edit_hospital/<int:hospital_id>", methods=["POST"])
    @admin_required
    def admin_edit_hospital(hospital_id):
        """Edit an existing hospital (Admin only)."""
        hospital = Hospital.query.get_or_404(hospital_id)
        
        name = request.form.get("name")
        location = request.form.get("location")
        rating = request.form.get("rating", type=float)
        description = request.form.get("description")
        phone = request.form.get("phone")
        facilities = request.form.get("facilities")
        
        # Handle Image Upload
        image_file = request.files.get("image")
        if image_file and image_file.filename:
            filename = secure_filename(image_file.filename)
            upload_path = os.path.join(current_app.root_path, 'static', 'image', filename)
            os.makedirs(os.path.dirname(upload_path), exist_ok=True)
            image_file.save(upload_path)
            hospital.image_filename = filename

        if name and location:
            try:
                hospital.name = name
                hospital.location = location
                hospital.rating = rating if rating is not None else hospital.rating
                hospital.description = description
                hospital.phone = phone
                hospital.facilities = facilities
                
                db.session.commit()
                
                message = f"Hospital '{name}' updated successfully!"
                if request.headers.get('Accept') == 'application/json' or request.is_json:
                    return jsonify({"success": True, "message": message})
                    
                flash(message, "success")
            except Exception as e:
                db.session.rollback()
                current_app.logger.error(f"Error updating hospital: {e}")
                
                if request.headers.get('Accept') == 'application/json' or request.is_json:
                    return jsonify({"success": False, "message": str(e)}), 500
                    
                flash(f"Error updating hospital: {str(e)}", "danger")
        else:
            message = "Name and Location are required."
            if request.headers.get('Accept') == 'application/json' or request.is_json:
                return jsonify({"success": False, "message": message}), 400
                
            flash(message, "danger")

        return redirect(url_for("admin_dashboard"))

    @app.route("/admin/delete_hospital/<int:hospital_id>", methods=["POST"])
    @login_required
    def admin_delete_hospital(hospital_id):
        """Delete a hospital (Admin only)."""
        if not current_user.is_admin:
            if request.headers.get('Accept') == 'application/json':
                return jsonify({"success": False, "message": "Unauthorized"}), 403
            return redirect(url_for("index"))

        hospital = Hospital.query.get_or_404(hospital_id)
        db.session.delete(hospital)
        db.session.commit()
        
        message = "Hospital deleted successfully!"
        if request.headers.get('Accept') == 'application/json':
            return jsonify({"success": True, "message": message})
            
        flash(message, "success")
        return redirect(url_for("admin_dashboard"))

    @app.route("/admin/add_doctor", methods=["POST"])
    @login_required
    def admin_add_doctor():
        """Add a new doctor (Admin only)."""
        if not current_user.is_admin:
            if request.headers.get('Accept') == 'application/json':
                return jsonify({"success": False, "message": "Unauthorized"}), 403
            return redirect(url_for("index"))

        if request.is_json:
            data = request.get_json()
            name = data.get("name")
            specialization = data.get("specialization")
            hospital_id = data.get("hospital_id")
        else:
            name = request.form.get("name")
            specialization = request.form.get("specialization")
            hospital_id = request.form.get("hospital_id")

        if name and specialization and hospital_id:
            new_doctor = Doctor(
                name=name,
                specialization=specialization,
                hospital_id=int(hospital_id)
            )
            db.session.add(new_doctor)
            db.session.commit()
            message = "Doctor added successfully!"
            if request.headers.get('Accept') == 'application/json':
                return jsonify({"success": True, "message": message})
            flash(message, "success")
        else:
            message = "All fields are required."
            if request.headers.get('Accept') == 'application/json':
                return jsonify({"success": False, "message": message}), 400
            flash(message, "danger")

        return redirect(url_for("admin_dashboard"))

    @app.route("/admin/delete_doctor/<int:doctor_id>", methods=["POST"])
    @login_required
    def admin_delete_doctor(doctor_id):
        """Delete a doctor (Admin only)."""
        if not current_user.is_admin:
            if request.headers.get('Accept') == 'application/json':
                return jsonify({"success": False, "message": "Unauthorized"}), 403
            return redirect(url_for("index"))

        doctor = Doctor.query.get_or_404(doctor_id)
        db.session.delete(doctor)
        db.session.commit()
        
        message = "Doctor deleted successfully!"
        if request.headers.get('Accept') == 'application/json':
            return jsonify({"success": True, "message": message})
            
        flash(message, "success")
        return redirect(url_for("admin_dashboard"))

    @app.route("/admin/complete_appointment/<int:appointment_id>", methods=["POST"])
    @login_required
    def admin_complete_appointment(appointment_id):
        """Mark appointment as completed (Admin only)."""
        if not current_user.is_admin:
            if request.headers.get('Accept') == 'application/json':
                return jsonify({"success": False, "message": "Unauthorized"}), 403
            return redirect(url_for("index"))

        appt = Appointment.query.get_or_404(appointment_id)
        appt.status = "Completed"
        db.session.commit()
        
        message = "Appointment marked as completed."
        if request.headers.get('Accept') == 'application/json':
            return jsonify({"success": True, "message": message})
            
        flash(message, "success")
        return redirect(url_for("admin_dashboard"))

    @app.route("/cancel-booking/<int:appointment_id>", methods=["POST"])
    @login_required
    def cancel_booking(appointment_id: int):
        appointment = Appointment.query.filter_by(
            id=appointment_id, user_id=current_user.id
        ).first_or_404()

        if appointment.status != "Cancelled":
            appointment.status = "Cancelled"
            db.session.commit()
            message = "Appointment cancelled."
            category = "info"
        else:
            message = "Appointment was already cancelled."
            category = "warning"

        if request.is_json or request.headers.get('Accept') == 'application/json':
            return jsonify({"success": True, "message": message})
        
        flash(message, category)
        return redirect(url_for("booking_details"))

    @app.route("/chatbot")
    @login_required
    def chatbot():
        has_key = bool((current_app.config.get("GEMINI_API_KEY") or "").strip())
        if request.headers.get('Accept') == 'application/json':
            return jsonify({"gemini_configured": has_key})
        return send_from_directory(os.path.join(_base_dir, 'frontend', 'dist'), 'index.html')

    @app.route("/chatbot/ask", methods=["POST"])
    @login_required
    def chatbot_ask():
        data = request.get_json(silent=True) or {}
        user_message = (data.get("message") or "").strip()

        if not user_message:
            return jsonify({"reply": "Please enter a question."}), 400

        reply_text = generate_gemini_response(user_message)
        return jsonify({"reply": reply_text})

    @app.route("/make-me-admin")
    @login_required
    def make_me_admin():
        """Temporary route to make current user an admin for testing."""
        from models import User
        user = User.query.get(current_user.id)
        user.is_admin = True
        db.session.commit()
        flash("You are now an Admin! Please logout and login again to refresh your session.", "success")
        return redirect(url_for("index"))

    # Serve React Static Assets
    @app.route('/assets/<path:path>')
    def serve_assets(path):
        return send_from_directory(os.path.join(_base_dir, 'frontend', 'dist', 'assets'), path)

    # Catch-all route to serve React App for any unknown routes (SPA support)
    @app.route('/', defaults={'path': ''})
    @app.route('/<path:path>')
    def catch_all(path):
        # Allow existing routes to work
        # This is reached only if no other route matches
        if path.startswith('api/') or path.startswith('static/'):
            return "Not Found", 404
            
        # Return React index.html for everything else
        return send_from_directory(os.path.join(_base_dir, 'frontend', 'dist'), 'index.html')

    return app


def seed_doctors():
    """Populate a few sample doctors if the table is empty and a hospital exists."""
    # Note: We keep this idempotent so that adding a new sample doctor
    # still works even if the DB already contains older seeded rows.
    existing_names = {d.name for d in Doctor.query.all()}
    
    # Get the first available hospital to link to (otherwise seeding will fail)
    first_hospital = Hospital.query.first()
    if not first_hospital:
        return

    sample_doctors = [
        Doctor(
            name="Dr. Aisha Sharma",
            specialization="Cardiologist",
            image_filename="sharma.png",
            hospital_id=first_hospital.id
        ),
        Doctor(
            name="Dr. Rohan Verma",
            specialization="Orthopedic Surgeon",
            image_filename="doctor2.png",
            hospital_id=first_hospital.id
        ),
        Doctor(
            name="Dr. Neha Kapoor",
            specialization="Pediatrician",
            image_filename="doctor3.png",
            hospital_id=first_hospital.id
        ),
        Doctor(
            name="Dr. Vikram Singh",
            specialization="General Physician",
            image_filename="doctor.png",
            hospital_id=first_hospital.id
        ),
    ]

    for doc in sample_doctors:
        if doc.name not in existing_names:
            db.session.add(doc)

    db.session.commit()


def generate_gemini_response(user_message: str) -> str:
    """Call Google Gemini API (supports both new google-genai and legacy google-generativeai SDKs)."""
    if genai_sdk is None:
        return "Gemini SDK not installed. Run: pip install google-genai"

    api_key = (current_app.config.get("GEMINI_API_KEY") or "").strip()
    if not api_key:
        return (
            "Gemini API key is not configured. "
            "Create a .env file in the project folder with: GEMINI_API_KEY=your_key"
        )

    prompt = (
        "You are a helpful virtual health assistant for a hospital. "
        "Provide general health information and guidance, but remind users that "
        "this does not replace professional medical advice or emergency care.\n\n"
        f"Patient question: {user_message}"
    )

    last_error = None

    def _text_from_response(response):
        if not response:
            return ""
        if getattr(response, "text", None):
            return response.text.strip()
        # Fallback for different response shapes
        if getattr(response, "candidates", None):
            for c in response.candidates:
                parts = getattr(getattr(c, "content", None), "parts", None) or []
                for p in parts:
                    if getattr(p, "text", None):
                        return p.text.strip()
        return ""

    if _gemini_sdk == "new":
        # New SDK: google-genai (Client, client.models.generate_content)
        for model_name in ("gemini-2.5-flash", "gemini-2.5-flash-lite", "gemini-2.0-flash", "gemini-1.5-flash"):
            try:
                client = genai_sdk.Client(api_key=api_key)
                response = client.models.generate_content(model=model_name, contents=prompt)
                text = _text_from_response(response)
                if text:
                    return text
            except Exception as e:
                if current_app.debug:
                    current_app.logger.warning("Gemini %s error: %s", model_name, e)
                last_error = e
    else:
        # Legacy SDK: google-generativeai (GenerativeModel, generate_content)
        genai_sdk.configure(api_key=api_key)
        for model_name in ("gemini-2.5-flash", "gemini-2.0-flash", "gemini-1.5-flash"):
            try:
                model = genai_sdk.GenerativeModel(model_name)
                response = model.generate_content(prompt)
                text = _text_from_response(response)
                if text:
                    return text
            except Exception as e:
                if current_app.debug:
                    current_app.logger.warning("Gemini %s error: %s", model_name, e)
                last_error = e

    err_msg = str(last_error) if last_error else "Unknown error"
    if current_app.debug:
        return "Gemini API error: " + err_msg[:300]
    return (
        "Sorry, I could not reach the AI service. "
        "Check that GEMINI_API_KEY in .env is correct and has quota."
    )


app = create_app()


if __name__ == "__main__":
    # Enable debug for development; disable in production deployments
    # Use socketio.run instead of app.run for WebSocket support
    socketio.run(app, debug=True)

