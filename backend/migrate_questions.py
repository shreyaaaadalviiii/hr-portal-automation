import sqlite3

conn = sqlite3.connect("surveys.db")
cur = conn.cursor()

columns = [row[1] for row in cur.execute("PRAGMA table_info(questions);")]

if "is_custom" not in columns:
    cur.execute(
        "ALTER TABLE questions ADD COLUMN is_custom INTEGER DEFAULT 0"
    )
    print("Added is_custom")

if "survey_id" not in columns:
    cur.execute(
        "ALTER TABLE questions ADD COLUMN survey_id INTEGER"
    )
    print("Added survey_id")

if "category" not in columns:
    cur.execute(
        "ALTER TABLE questions ADD COLUMN category TEXT"
    )
    print("Added category")

conn.commit()
conn.close()

print("Migration complete.")