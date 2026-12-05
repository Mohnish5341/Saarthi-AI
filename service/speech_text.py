from config.client import get_client

client = get_client()

def transcribe_audio(audio_file):
    response = client.speech_to_text.transcribe(
        file=audio_file,
        model="saaras:v4",
        mode="transcribe"
    )
    return response.transcript
