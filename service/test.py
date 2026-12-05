from fileinput import filename
import io
from langchain_chroma import Chroma
import chromadb
import requests
import zipfile
import re
from langchain_text_splitters import RecursiveCharacterTextSplitter
from langchain_ollama import OllamaEmbeddings

def chunk_markdown(data: str):
    # Completely remove all images (Base64 data, URLs, and file paths)
    # print(data)
    data = re.sub(r'!\[.*?\]\([^\)]+\)', '', data)

    text_splitter = RecursiveCharacterTextSplitter(
        chunk_size=800,
        chunk_overlap=120,
    )
    
    chunks = text_splitter.split_text(data)
    return chunks

def generate_embeddings(chunks):
    embeddings = OllamaEmbeddings(model="bge-m3")
    chunk_embeddings = embeddings.embed_documents(chunks)
    print(chunk_embeddings)
    return chunks, chunk_embeddings


# url = "https://appsprodaksharpublicsa.blob.core.windows.net/akshar-uploads/019e90df-a033-7c20-93de-678708c4117e/019e90df-a06c-7d9a-af6d-873e2cc0f9b1/outputs/01a081db-0989-7bbd-9abd-c5e122fed823.zip?rscd=attachment%3B+filename%3D%22sample_rag.zip%22&se=2026-09-15T16%3A30%3A18Z&sig=%2BmLqANg2xfnOV9iIlOOXf30Kr4qOcpbXIdtsbsmG9Fs%3D&ske=2026-09-15T16%3A30%3A18Z&skoid=ea92e965-15d8-4555-a267-7367a2169bf3&sks=b&skt=2026-09-08T16%3A30%3A08Z&sktid=d1338f9b-2c29-4ab4-b3f2-ffd01533d16f&skv=2026-06-06&sp=r&spr=https&sr=b&st=2026-09-08T16%3A30%3A08Z&sv=2026-06-06"
# response = requests.get(url)
# if response.status_code == 200:
#     with zipfile.ZipFile(io.BytesIO(response.content)) as f:
#         md_filename=next(i for i in f.namelist() if i.endswith('.md'))
#         data=f.read(md_filename).decode("utf-8")

#     chunks = chunk_markdown(data)
#     metadatas = [{"filename": "sample_rag.pdf", "category": "public"}] * len(chunks)
#     embedding_model = OllamaEmbeddings(model="bge-m3")
#     # chunks, chunk_embeddings = generate_embeddings(chunks)
    

#     vector_store = Chroma.from_texts(
#     texts=chunks,                           # Raw text chunks
#     embedding=embedding_model,              # Model instance (not pre-calculated floats)
#     metadatas=metadatas,                    # List of dicts
#     collection_name="public",
#     persist_directory="./chromadb/public"
# )

# client = chromadb.PersistentClient(path="./chromadb/public")
# collection = client.get_collection(name="public")
# collection.delete(where={"filename": "sample_rag.pdf"})

embeddings = OllamaEmbeddings(model="bge-m3")
client = chromadb.PersistentClient(path="./chromadb/public")
collection = client.get_collection(name="public")
query_vector = embeddings.embed_query("Summarize Curriculum Content")
results = collection.query(
    query_embeddings=[query_vector],
    n_results=5,
    where={"filename": "sample_rag.pdf"}
    )

print("Query Results:", results.get("documents", []))