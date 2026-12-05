import io
import json
import re
import time
import zipfile
import requests
import chromadb
from config.client import get_client
from config.mysql_db import get_db_connection
from langchain_chroma import Chroma
from langchain_text_splitters import RecursiveCharacterTextSplitter
from langchain_ollama import OllamaEmbeddings
from flask import session

client = get_client()

def chunk_markdown(data: str):
    # Completely remove all images (Base64 data, URLs, and file paths)
    data = re.sub(r'!\[.*?\]\([^)]+\)', '', data)
    text_splitter = RecursiveCharacterTextSplitter(
        chunk_size=800,
        chunk_overlap=120,
    )
    chunks = text_splitter.split_text(data)
    return chunks

def generate_embeddings(chunks):
    embeddings = OllamaEmbeddings(model="bge-m3")
    chunk_embeddings = embeddings.embed_documents(chunks)
    return chunk_embeddings

def digitise_document(file_bytes: bytes, file_name: str, file_type: str):
    try:
        # Wrap bytes in a file-like memory stream
        file_stream = io.BytesIO(file_bytes)
        job = client.doc_ai.digitise(
            file=[(file_name, file_stream, f"application/{file_type}")],
            output_format="md",
        )
        # Poll until the job reaches a terminal state
        TERMINAL = {"completed", "partially_completed", "failed", "rejected"}
        while True:
            st = client.doc_ai.get_status(job_id=job.job_id)
            if st.status.lower() in TERMINAL:
                break
        # Fetch the output
        if st.status.lower() in ("completed", "partially_completed"):
            results = client.doc_ai.get_download_url(job_id=job.job_id)
            return results.url
        else:
            raise Exception(f"Job failed with status: {st.status}")
    except Exception as e:
        raise Exception(f"Sarvam AI Error:{e}")

def save_document_to_db(file_bytes: bytes, file_name: str, file_type: str, category: str):
    try:
        url = digitise_document(file_bytes, file_name, file_type)
        # url = "https://appsprodaksharpublicsa.blob.core.windows.net/akshar-uploads/019e90df-a033-7c20-93de-678708c4117e/019e90df-a06c-7d9a-af6d-873e2cc0f9b1/outputs/01a081db-0989-7bbd-9abd-c5e122fed823.zip?rscd=attachment%3B+filename%3D%22sample_rag.zip%22&se=2026-09-15T16%3A30%3A18Z&sig=%2BmLqANg2xfnOV9iIlOOXf30Kr4qOcpbXIdtsbsmG9Fs%3D&ske=2026-09-15T16%3A30%3A18Z&skoid=ea92e965-15d8-4555-a267-7367a2169bf3&sks=b&skt=2026-09-08T16%3A30%3A08Z&sktid=d1338f9b-2c29-4ab4-b3f2-ffd01533d16f&skv=2026-06-06&sp=r&spr=https&sr=b&st=2026-09-08T16%3A30%3A08Z&sv=2026-06-06"
        response = requests.get(url)
        if response.status_code == 200:
            with zipfile.ZipFile(io.BytesIO(response.content)) as f:
                md_filename = next(i for i in f.namelist() if i.endswith('.md'))
                data = f.read(md_filename).decode("utf-8")

            # Compute metadata based on decoded markdown string
            md_file_size = len(data.encode("utf-8"))
            md_file_type = "markdown"

            connection = get_db_connection()
            with connection.cursor() as cursor:
                cursor.execute(
                    """
                    INSERT INTO saarthi.files
                    (email, file_name, file_data, file_type, file_size, category, is_public)
                    VALUES (%s, %s, %s, %s, %s, %s, %s)
                    """,
                    (session["email"], file_name, data.encode("utf-8"), md_file_type, md_file_size, category, True)
                )
                file_id = cursor.lastrowid

                # Chunk document
                chunks = chunk_markdown(data)

                # Prepare metadata
                metadatas = [
                    {
                        "filename": file_name,
                        "category": category,
                        "file_id": str(file_id),
                        "chunk_index": index
                    }
                    for index in range(len(chunks))
                ]

                # Initialize Ollama Embedding Model Instance
                embeddings_model = OllamaEmbeddings(model="bge-m3")
                chroma_ids = [f"file_{file_id}_chunk_{index}" for index in range(len(chunks))]

                vector_store = Chroma(
                    collection_name=category,
                    embedding_function=embeddings_model,
                    persist_directory=f"./chromadb/{category}"
                )
                vector_store.add_texts(
                    texts=chunks,
                    metadatas=metadatas,
                    ids=chroma_ids)

                # Store chunks in MySQL
                for index, chunk in enumerate(chunks):
                    cursor.execute(
                        """
                        INSERT INTO saarthi.file_chunks
                        (file_id, chroma_doc_id, chunk_index, chunk_text, chunk_metadata)
                        VALUES (%s, %s, %s, %s, %s)
                        """,
                        (
                            file_id,
                            chroma_ids[index],
                            index,
                            chunk,
                            json.dumps(metadatas[index])
                        )
                    )

                connection.commit()

            connection.close()

            return True
        else:
            raise Exception(f"Failed to download digitised document. Status code: {response.status_code}")
    except Exception as e:
        raise Exception(f"Error saving document to database: {e}")

def get_documents_from_db(category: str):
    try:
        connection = get_db_connection()

        if connection is None:
            raise Exception("Could not connect to MySQL")

        with connection.cursor(dictionary=True) as cursor:
            cursor.execute(
                """
                SELECT id, file_name, category, file_size, file_type, created_at
                FROM saarthi.files
                WHERE email = %s AND category = %s
                ORDER BY created_at DESC
                """,
                (session["email"], category)
            )

            documents = cursor.fetchall()

        connection.close()

        return documents

    except Exception as e:
        raise Exception(f"Error retrieving documents: {e}")

def get_form_rag(file_ids: list, query: str, category: str):
    try:
        embeddings = OllamaEmbeddings(model="bge-m3")
        client = chromadb.PersistentClient(path="./chromadb/" + category)
        collection = client.get_collection(name=category)
        query_vector = embeddings.embed_query(query)

        results = collection.query(
            query_embeddings=[query_vector],
            n_results=3,
            where={
                "file_id": {
                    "$in": [
                        str(file_id)
                        for file_id in file_ids
                    ]
                }
            }
        )

        return results.get("documents", [[]])[0]

    except Exception as e:
        raise Exception(f"Error retrieving RAG: {e}")

def delete_document_from_db(file_name: str, category: str):
    try:
        connection = get_db_connection()

        if connection is None:
            raise Exception("Could not connect to MySQL")

        with connection.cursor(dictionary=True) as cursor:
            cursor.execute(
                """
                SELECT id
                FROM saarthi.files
                WHERE file_name = %s AND category = %s
                LIMIT 1
                """,
                (file_name, category)
            )
            file = cursor.fetchone()

            if not file:
                raise Exception(f"File not found: {file_name}")

            file_id = file["id"]

            cursor.execute(
                """
                SELECT chroma_doc_id
                FROM saarthi.file_chunks
                WHERE file_id = %s
                """,
                (file_id,)
            )
            chunks = cursor.fetchall()

            chroma_ids = [row["chroma_doc_id"] for row in chunks]

            client = chromadb.PersistentClient(
                path="./chromadb/" + category
            )
            collection = client.get_collection(name=category)

            if chroma_ids:
                collection.delete(ids=chroma_ids)

            cursor.execute(
                "DELETE FROM saarthi.files WHERE id = %s",
                (file_id,)
            )

            connection.commit()

        connection.close()

        return True

    except Exception as e:
        raise Exception(f"Error deleting document: {e}")