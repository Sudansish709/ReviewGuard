import os
from flask import Flask,jsonify
from flask_cors import CORS
from dotenv import load_dotenv
load_dotenv()
from database import init_db,conn
from werkzeug.security import generate_password_hash
def create_app():
    app=Flask(__name__); app.config["SECRET_KEY"]=os.getenv("SECRET_KEY","change-me"); app.config["MAX_CONTENT_LENGTH"]=2*1024*1024
    CORS(app,origins=os.getenv("FRONTEND_ORIGIN","http://localhost:5173").split(","))
    init_db(); c=conn()
    if not c.execute("SELECT 1 FROM users WHERE email='demo@reviewguard.ai'").fetchone():
        c.execute("INSERT INTO users(name,email,password_hash) VALUES(?,?,?)",("Demo User","demo@reviewguard.ai",generate_password_hash("Demo@1234",method="pbkdf2:sha256"))); c.commit()
    c.close()
    from routes.api import bp; app.register_blueprint(bp)
    @app.errorhandler(413)
    def big(e): return jsonify(error="File too large (max 2 MB)"),413
    @app.errorhandler(Exception)
    def err(e):
        code=getattr(e,"code",500); return jsonify(error=str(getattr(e,"description",e)) if code!=500 else "Server error"),code
    return app
if __name__=="__main__": create_app().run(port=5001,debug=os.getenv("FLASK_DEBUG")=="1")
