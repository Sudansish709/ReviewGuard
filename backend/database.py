import sqlite3,os
DB=os.getenv("DATABASE_PATH",os.path.join(os.path.dirname(__file__),"reviewguard.db"))
def conn():
    c=sqlite3.connect(DB); c.row_factory=sqlite3.Row; c.execute("PRAGMA foreign_keys=ON"); return c
def init_db():
    c=conn(); c.executescript("""
CREATE TABLE IF NOT EXISTS users(id INTEGER PRIMARY KEY AUTOINCREMENT,name TEXT NOT NULL,email TEXT UNIQUE NOT NULL,password_hash TEXT NOT NULL,created_at TEXT DEFAULT CURRENT_TIMESTAMP);
CREATE TABLE IF NOT EXISTS reviews(id INTEGER PRIMARY KEY AUTOINCREMENT,user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,product_name TEXT,category TEXT,review_text TEXT NOT NULL,rating INTEGER CHECK(rating BETWEEN 1 AND 5),prediction TEXT,confidence REAL,details TEXT,created_at TEXT DEFAULT CURRENT_TIMESTAMP);
CREATE TABLE IF NOT EXISTS reviewer_features(id INTEGER PRIMARY KEY AUTOINCREMENT,review_id INTEGER NOT NULL REFERENCES reviews(id) ON DELETE CASCADE,account_age INTEGER,total_reviews INTEGER,verified_purchase INTEGER,recent_reviews INTEGER,average_rating REAL);
CREATE TABLE IF NOT EXISTS support_tickets(id INTEGER PRIMARY KEY AUTOINCREMENT,user_id INTEGER REFERENCES users(id),name TEXT,email TEXT,subject TEXT NOT NULL,message TEXT NOT NULL,created_at TEXT DEFAULT CURRENT_TIMESTAMP,status TEXT DEFAULT 'open');
"""); c.commit(); c.close()
