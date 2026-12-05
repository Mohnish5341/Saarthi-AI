from config.client import get_client

client = get_client()

def text_to_speech(text):
    response = client.text_to_speech.convert(
        text=text,
        language_code="en-IN",
        model="bulbul:v3",
        speaker="shubh"
    )
    return response.audios[0]

# # Play the audio
# play(response)

# # Save the response to a file
# save(response, "output.wav")
