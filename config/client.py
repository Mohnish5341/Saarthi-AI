from dotenv import load_dotenv
from sarvamai import SarvamAI
import os
load_dotenv()

def get_client():
    return SarvamAI(
        api_subscription_key= os.getenv("SARVAM_API_KEY")
    )