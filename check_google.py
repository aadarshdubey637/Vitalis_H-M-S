import os
import requests
from dotenv import load_dotenv

load_dotenv()

def check_google_api():
    api_key = os.getenv("GOOGLE_MAPS_API_KEY")
    if not api_key or "YOUR_API_KEY" in api_key:
        print("\n❌ ERROR: .env file mein 'GOOGLE_MAPS_API_KEY' nahi mili.")
        return

    print(f"\n🔍 Testing Google API with key: {api_key[:5]}...{api_key[-5:]}")
    
    url = "https://places.googleapis.com/v1/places:searchNearby"
    headers = {
        "Content-Type": "application/json",
        "X-Goog-Api-Key": api_key,
        "X-Goog-FieldMask": "places.displayName"
    }
    body = {
        "includedTypes": ["hospital"],
        "maxResultCount": 1,
        "locationRestriction": {"circle": {"center": {"latitude": 23.2599, "longitude": 77.4126}, "radius": 500.0}}
    }

    try:
        response = requests.post(url, headers=headers, json=body)
        if response.status_code == 200:
            print("✅ SUCCESS: Google Places API (New) ekdum mast kaam kar rahi hai!")
        elif response.status_code == 403:
            print("❌ FAILED: API abhi tak active nahi hui hai. Shayad billing setup adhura hai.")
            print(f"Detail: {response.json().get('error', {}).get('message')}")
        else:
            print(f"❌ FAILED: Kuch error aaya hai (Status: {response.status_code})")
            print(f"Detail: {response.text}")
    except Exception as e:
        print(f"❌ EXCEPTION: Connection error: {str(e)}")

if __name__ == "__main__":
    check_google_api()
