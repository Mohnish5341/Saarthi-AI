import io
import time
import zipfile
import requests
import re
from config.client import get_client


client = get_client()


def analyze_image(images: list):
    """Digitizes images using Sarvam Document AI and returns the result."""

    results = []
    for image in images:
        file_name = image["name"]
        file_bytes = image["bytes"]
        content_type = image["type"]
        file_stream = io.BytesIO(file_bytes)
        job = client.doc_ai.digitise(
            file=[(file_name,file_stream,content_type,)],
            language="hi-IN",
            output_format="md",
        )
        TERMINAL = {"completed","partially_completed","failed","rejected",}
        while True:
            st = client.doc_ai.get_status(job_id=job.job_id)
            if st.status.lower() in TERMINAL:
                break
        if st.status.lower() in (
            "completed",
            "partially_completed",
        ):
            results_url = client.doc_ai.get_download_url(
                job_id=job.job_id
            )
            response = requests.get(
                results_url.url
            )
            if response.status_code == 200:
                with zipfile.ZipFile(io.BytesIO(response.content)) as f:
                    md_filename = next(i for i in f.namelist() if i.endswith(".md"))
                    data = f.read(md_filename).decode("utf-8")
                    data = re.sub(r'!\[.*?\]\([^)]+\)', '', data)
                    results.append(f"Image: {file_name}\n{data}")
            else:
                results.append(f"Unable to download result for {file_name}")
        else:
            results.append(f"Job failed for {file_name}: {st.status}")
    return "\n\n".join(results)