import sqlite3
from flask import Flask, jsonify, request, abort
from argparse import ArgumentParser

DB_NAME = "notes.db"

app = Flask(__name__)

def init_db():
    conn = sqlite3.connect(DB_NAME)
    cur = conn.cursor()
    cur.execute('''
        CREATE TABLE IF NOT EXISTS notes (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            title TEXT NOT NULL,
            content TEXT NOT NULL,
            isFavorite INTEGER DEFAULT 0,
            createdAt TEXT,
            updatedAt TEXT
        )
    ''')
    conn.commit()
    conn.close()

@app.route("/notes", methods=["GET"])
def get_notes():
    conn = sqlite3.connect(DB_NAME)
    conn.row_factory = sqlite3.Row
    cur = conn.cursor()

    cur.execute("SELECT * FROM notes ORDER BY updatedAt DESC")
    rows = cur.fetchall()
    conn.close()

    notes = []
    for row in rows:
        notes.append({
            "id": row["id"],
            "title": row["title"],
            "content": row["content"],
            "isFavorite": bool(row["isFavorite"]),
            "createdAt": row["createdAt"],
            "updatedAt": row["updatedAt"],
        })

    return jsonify(notes)

@app.route('/notes/<int:note_id>', methods=['GET', 'PUT'])
def note_detail(note_id):
    if request.method == 'GET':
        conn = sqlite3.connect(DB_NAME)
        cursor = conn.cursor()
        cursor.execute("SELECT id, title, content, isFavorite FROM notes WHERE id=?", (note_id,))
        row = cursor.fetchone()
        conn.close()

        if row:
            return jsonify({
                "id": row[0],
                "title": row[1],
                "content": row[2],
                "isFavorite": bool(row[3])
            })
        else:
            abort(404, description="Note not found")

    elif request.method == 'PUT':
        data = request.json
        if not data:
            abort(400, description="Missing data")

        title = data.get("title")
        content = data.get("content")
        is_favorite = int(data.get("isFavorite", 0))

        conn = sqlite3.connect(DB_NAME)
        cursor = conn.cursor()
        cursor.execute("""
            UPDATE notes
            SET title=?, content=?, isFavorite=?, updatedAt=datetime('now')
            WHERE id=?
        """, (title, content, is_favorite, note_id))
        conn.commit()
        conn.close()

        return jsonify({
            "id": note_id,
            "title": title,
            "content": content,
            "isFavorite": bool(is_favorite)
        })

@app.route("/notes", methods=["POST"])
def add_note():
    data = request.get_json()
    if not data:
        abort(400, description="Missing data")

    conn = sqlite3.connect(DB_NAME)
    cur = conn.cursor()

    cur.execute("""
        INSERT INTO notes (title, content, isFavorite, createdAt, updatedAt)
        VALUES (?, ?, ?, datetime('now'), datetime('now'))
    """, (data["title"], data["content"], int(data.get("isFavorite", 0))))

    conn.commit()
    note_id = cur.lastrowid
    conn.close()

    return jsonify({"id": note_id, "message": "Note created successfully"})



@app.route("/notes/<int:note_id>", methods=["DELETE"])
def delete_note(note_id):
    conn = sqlite3.connect(DB_NAME)
    cur = conn.cursor()

    cur.execute("DELETE FROM notes WHERE id=?", (note_id,))
    conn.commit()

    if cur.rowcount == 0:
        conn.close()
        abort(404, description="Note not found")

    conn.close()
    return jsonify({"message": f"Note {note_id} deleted successfully"})

@app.route("/favorites", methods=["GET"])
def get_favorites():
    conn = sqlite3.connect(DB_NAME)
    conn.row_factory = sqlite3.Row
    cur = conn.cursor()

    cur.execute("SELECT * FROM notes WHERE isFavorite=1 ORDER BY updatedAt DESC")
    rows = cur.fetchall()
    conn.close()

    favorites = []
    for row in rows:
        favorites.append({
            "id": row["id"],
            "title": row["title"],
            "content": row["content"],
            "isFavorite": bool(row["isFavorite"]),
            "createdAt": row["createdAt"],
            "updatedAt": row["updatedAt"],
        })

    return jsonify(favorites)



if __name__ == "__main__":
    parser = ArgumentParser()
    parser.add_argument("--port", type=int, default=5000)
    args = parser.parse_args()

    init_db()
    app.run(host="0.0.0.0", port=args.port, debug=True)
