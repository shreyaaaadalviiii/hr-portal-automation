import sqlite3

conn = sqlite3.connect("surveys.db")
cur = conn.cursor()

emails = [
    "shreyd05+1@gmail.com",
    "shreyd05+2@gmail.com",
    "shreyd05+3@gmail.com",
    "shreyd05+4@gmail.com",
    "shreyd05+5@gmail.com",
    "shreyd05+6@gmail.com",
    "shreyd05+7@gmail.com",
]

for i, email in enumerate(emails, start=1):
    cur.execute(
        "UPDATE users SET email=? WHERE id=?",
        (email, i)
    )

conn.commit()

print("Updated users:")
for row in cur.execute("SELECT id,name,email FROM users"):
    print(row)

conn.close()