from app import create_app
from models import db, Hospital, Doctor, User, Appointment
from datetime import datetime

app = create_app()

def sync_and_seed():
    with app.app_context():
        print("Resetting database to sync all columns (created_at, phone, etc.)...")
        # Disable foreign key checks for clean drop
        db.session.execute(db.text("SET FOREIGN_KEY_CHECKS = 0;"))
        db.drop_all()
        db.create_all()
        db.session.execute(db.text("SET FOREIGN_KEY_CHECKS = 1;"))
        
        print("Adding sample hospitals...")
        h1 = Hospital(
            name="Bansal Hospital",
            location="Shahpura, Bhopal",
            phone="+91 755 4086000",
            facilities="Emergency, ICU, Cardiology, Radiology",
            rating=4.8,
            description="Bansal Hospital is a multi-speciality hospital known for its world-class healthcare facilities.",
            image_filename="bansal.png"
        )
        h2 = Hospital(
            name="AIIMS Bhopal",
            location="Saket Nagar, Bhopal",
            phone="+91 755 2672317",
            facilities="Research, Trauma Center, Outpatient",
            rating=4.5,
            description="All India Institute of Medical Sciences (AIIMS) is a premier medical research hospital.",
            image_filename="aiims.png"
        )
        h3 = Hospital(
            name="Apollo Hospital",
            location="Arera Colony, Bhopal",
            phone="+91 755 2767122",
            facilities="Pharmacy, Blood Bank, Oncology",
            rating=4.7,
            description="Apollo Hospitals is one of the most trusted healthcare groups globally.",
            image_filename="apollo.png"
        )
        h4 = Hospital(
            name="JK Hospital",
            location="Kolar Road, Bhopal",
            phone="+91 755 4044444",
            facilities="Emergency, Maternity, ICU",
            rating=4.3,
            description="JK Hospital is a multi-speciality hospital providing quality healthcare at affordable prices.",
            image_filename="jk.png"
        )
        
        db.session.add_all([h1, h2, h3, h4])
        db.session.commit()
        
        print("Adding doctors...")
        d1 = Doctor(name="Dr. Sameer Bansal", specialization="Cardiologist", hospital_id=h1.id)
        d2 = Doctor(name="Dr. Anjali Sharma", specialization="Neurologist", hospital_id=h1.id)
        d3 = Doctor(name="Dr. Rahul Verma", specialization="General Surgeon", hospital_id=h2.id)
        d4 = Doctor(name="Dr. Priya Kapoor", specialization="Pediatrician", hospital_id=h2.id)
        d5 = Doctor(name="Dr. Amit Khare", specialization="Gynecologist", hospital_id=h4.id)
        
        db.session.add_all([d1, d2, d3, d4, d5])
        db.session.commit()
        
        print("------------------------------------------")
        print("SUCCESS: Database fully synced and seeded!")
        print("------------------------------------------")

if __name__ == "__main__":
    sync_and_seed()
