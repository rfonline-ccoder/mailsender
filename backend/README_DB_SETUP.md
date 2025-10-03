MySQL configuration for backend (SQLAlchemy async)

Environment variables (create `backend/.env` or set in system):

- MYSQL_URL (optional, full DSN, e.g. `mysql+aiomysql://user:pass@localhost:3306/mailsender`)
- MYSQL_HOST (default: `localhost`)
- MYSQL_PORT (default: `3306`)
- MYSQL_USER (default: `root`)
- MYSQL_PASSWORD (default: empty)
- MYSQL_DB (default: `mailsender`)

Install dependencies:

```
pip install -r backend/requirements.txt
```

Run server:

```
uvicorn backend.server:app --reload
```

Initial tables are created automatically on startup.


