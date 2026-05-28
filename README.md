# Vitalis - Hospital Management System

Vitalis is a modern, full-stack Healthcare Management System designed to streamline hospital operations, doctor-patient interactions, and appointment scheduling.

## 🚀 Features

- **Full React Frontend**: A fast, responsive, and intuitive user interface built with React.
- **Flask API Backend**: Robust and scalable backend serving as a centralized API.
- **Doctor & Patient Portals**: Separate dashboards for doctors to manage appointments and patients to book services.
- **Real-time Notifications**: Instant updates for appointment status changes using Socket.io.
- **AI-Powered Symptom Checker**: Integrated Gemini AI to help users understand their symptoms.
- **Hospital Discovery**: Find and explore hospitals with integrated location services.
- **Multilingual Support**: Available in both English and Hindi.

## 🛠️ Tech Stack

- **Frontend**: React, Bootstrap 5, Axios, React Router.
- **Backend**: Python (Flask), Flask-SQLAlchemy, Flask-SocketIO.
- **Database**: MySQL / SQLite.
- **AI Integration**: Google Gemini API.

## 📋 Installation

### Backend Setup
1. Clone the repository:
   ```bash
   git clone https://github.com/aadarshdubey637/Vitalis_H-M-S.git
   cd Vitalis_H-M-S
   ```
2. Create and activate a virtual environment:
   ```bash
   python -m venv venv
   source venv/Scripts/activate  # On Windows
   ```
3. Install dependencies:
   ```bash
   pip install -r requirements.txt
   ```
4. Configure environment variables in a `.env` file:
   ```env
   DATABASE_URL=your_database_url
   GEMINI_API_KEY=your_gemini_api_key
   SECRET_KEY=your_secret_key
   ```
5. Run the application:
   ```bash
   python app.py
   ```

### Frontend Setup
1. Navigate to the frontend directory:
   ```bash
   cd frontend
   ```
2. Install Node dependencies:
   ```bash
   npm install
   ```
3. Build the project:
   ```bash
   npm run build
   ```

## 📄 License

This project is licensed under the MIT License.

---
Built with ❤️ for better healthcare.
