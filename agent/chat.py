import zipfile
import base64
from service.image_text import analyze_image
from dotenv import load_dotenv
from langchain_sarvam import ChatSarvam
from langchain.agents import create_agent
from langchain.tools import tool
import requests
from service.document_intelligence import get_form_rag, digitise_document
from config.client import get_client
import io
from langchain_text_splitters import RecursiveCharacterTextSplitter
import re
from service.image_text import analyze_image


load_dotenv()
client = get_client()

conversation_history = []

async def chat_agent(user_message: str, knowledge_base: list = None, images: list = None, uploaded_files: list = None):
    
    global conversation_history
    context_parts = []

    # 1. Deterministically pre-fetch Knowledge Base data if selected
    if knowledge_base and len(knowledge_base) > 0:
        try:
            file_ids = [
                document["file_id"]
                for document in knowledge_base
            ]
            category = knowledge_base[0]["category"]
            
            chunks = get_form_rag(
                file_ids=file_ids,
                query=user_message,
                category=category
            )
            if chunks:
                combined_kb = "\n\n".join(chunks)
                context_parts.append(f"=== KNOWLEDGE BASE DOCUMENTS ===\n{combined_kb}")
        except Exception as e:
            print(f"Knowledge base retrieval error: {e}")
            context_parts.append("=== KNOWLEDGE BASE DOCUMENTS ===\n[Error: Failed to retrieve information from the knowledge base.]")

    # 2. Handle Live Uploaded Documents (using digitise_document)
    if uploaded_files:
        for file in uploaded_files:
            file_bytes = file.read()
            file_name = file.filename
            file_type = file_name.split(".")[-1].lower()
                
            try:
                # Digitise document using Sarvam AI
                download_url = digitise_document(file_bytes, file_name, file_type)
                # Fetch and unpack the markdown zip file package
                response = requests.get(download_url)
                if response.status_code == 200:
                    with zipfile.ZipFile(io.BytesIO(response.content)) as z:
                        md_filename = next(i for i in z.namelist() if i.endswith('.md'))
                        data = z.read(md_filename).decode("utf-8")
                        data = re.sub(r'!\[.*?\]\([^)]+\)', '', data)
                        context_parts.append(f"--- Uploaded Document: {file_name} ---\n{data}")
                else:
                    raise Exception(f"Failed to download digitised package for {file_name}")
            except Exception as doc_err:
                print(f"Document processing error for {file_name}: {str(doc_err)}")
                context_parts.append(f"--- Uploaded Document: {file_name} ---\n[Error: Failed to process or digitise this document.]")

    # 3. Deterministically pre-fetch Image Analysis if uploaded
    if images and len(images) > 0:
        try:
            image_files = []
            for image in images:
                data_url = image["data"]
                if "," in data_url:
                    data_url = data_url.split(",", 1)[1]
                image_bytes = base64.b64decode(
                    data_url
                )
                image_files.append(
                    {
                        "name": image["name"],
                        "type": image["type"],
                        "bytes": image_bytes
                    }
                )
            image_result = analyze_image(image_files)
            if image_result:
                context_parts.append(f"=== UPLOADED IMAGE ANALYSIS ===\n{image_result}")
        except Exception as e:
            print(f"Image analysis error: {e}")
            context_parts.append("=== UPLOADED IMAGE ANALYSIS ===\n[Error: Failed to analyze the uploaded images.]")

    # 4. Build system prompt with pre-ingested context
    system_prompt = """You are SAARTHI AI, a versatile and intelligent enterprise AI assistant.
Your goal is to provide accurate, comprehensive, clear, and well-structured answers tailored to the user's intent—whether that is answering specific questions, summarizing documents, analyzing technical data, or assisting with general inquiries.
"""

    if context_parts:
        combined_context = "\n\n".join(context_parts)
        system_prompt += f"""

CRITICAL ACTIVE CONTEXT:
The following data has been automatically pre-loaded from the files or images selected/uploaded by the user. You MUST use this as your primary source of truth:

{combined_context}"""

    llm = ChatSarvam(model="sarvam-105b-conversations", temperature=0)
    
    # Since data is pre-ingested directly into the system prompt, no tools are needed!
    agent = create_agent(
        model=llm,
        tools=[],
        system_prompt=system_prompt,
    )

    messages = conversation_history[-12:]
    messages.append({"role": "user","content": user_message})
    response = await agent.ainvoke({"messages": messages}) 
    
    message = response["messages"][-1]
    conversation_history.extend([
        {"role": "user","content": user_message},
        {"role": "assistant","content": message.content}])
    conversation_history = conversation_history[-12:]
    
    return {
        "response": message.content,
        "input_tokens": message.usage_metadata.get("input_tokens", 0),
        "output_tokens": message.usage_metadata.get("output_tokens", 0),
        "total_tokens": message.usage_metadata.get("total_tokens", 0)
    }