import mysql.connector

def get_db_connection():
    try:
        mydb = mysql.connector.connect(
            host="localhost",
            user="mohnish",
            password="DAV@5341abc",
            database="saarthi"
        )
        return mydb
    except mysql.connector.Error as err:
        print(f"Error: {err}")
        return None
