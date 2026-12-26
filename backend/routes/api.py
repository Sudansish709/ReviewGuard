import json,re,io
from functools import wraps
from flask import Blueprint,request,jsonify,g,current_app
from werkzeug.security import generate_password_hash,check_password_hash
from itsdangerous import URLSafeTimedSerializer,BadSignature,SignatureExpired
import pandas as pd
from database import conn
from ai.predict import analyze,status
bp=Blueprint("api",__name__,url_prefix="/api")
EMAIL=re.compile(r"^[^@\s]+@[^@\s]+\.[^@\s]+$")
def ser(): return URLSafeTimedSerializer(current_app.config["SECRET_KEY"])
def bad(m,c=400): return jsonify(error=m),c
def auth(f):
    @wraps(f)
    def w(*a,**k):
        t=request.headers.get("Authorization","").replace("Bearer ","")
        try: g.uid=ser().loads(t,max_age=86400)["uid"]
        except (BadSignature,SignatureExpired): return bad("Unauthorized",401)
        return f(*a,**k)
    return w
@bp.post("/auth/register")
def register():
    d=request.get_json(silent=True) or {}; n,e,p=d.get("name","").strip(),d.get("email","").strip().lower(),d.get("password","")
    if len(n)<2 or not EMAIL.match(e) or len(p)<8: return bad("Valid name, email and password (8+ chars) required")
    c=conn()
    try: cur=c.execute("INSERT INTO users(name,email,password_hash) VALUES(?,?,?)",(n,e,generate_password_hash(p,method="pbkdf2:sha256"))); c.commit()
    except Exception: return bad("Email already registered",409)
    return jsonify(token=ser().dumps({"uid":cur.lastrowid}),user={"name":n,"email":e}),201
@bp.post("/auth/login")
def login():
    d=request.get_json(silent=True) or {}; u=conn().execute("SELECT * FROM users WHERE email=?",(d.get("email","").strip().lower(),)).fetchone()
    if not u or not check_password_hash(u["password_hash"],d.get("password","")): return bad("Invalid email or password",401)
    return jsonify(token=ser().dumps({"uid":u["id"]}),user={"name":u["name"],"email":u["email"]})
@bp.post("/auth/logout")
@auth
def logout(): return jsonify(message="Logged out (client discards token)")
@bp.get("/user/profile")
@auth
def profile():
    u=conn().execute("SELECT id,name,email,created_at FROM users WHERE id=?",(g.uid,)).fetchone(); return jsonify(dict(u))
def run(r): return analyze(r["text"],r["rating"],r["account_age"],r["total_reviews"],r["verified"],r["recent"],r["avg"])
def save(c,r,res,prod,cat,text,rating):
    cur=c.execute("INSERT INTO reviews(user_id,product_name,category,review_text,rating,prediction,confidence,details) VALUES(?,?,?,?,?,?,?,?)",(g.uid,prod,cat,text,rating,res["prediction"],res["confidence"],json.dumps(res)))
    c.execute("INSERT INTO reviewer_features(review_id,account_age,total_reviews,verified_purchase,recent_reviews,average_rating) VALUES(?,?,?,?,?,?)",(cur.lastrowid,r["account_age"],r["total_reviews"],int(r["verified"]),r["recent"],r["avg"])); return cur.lastrowid
def num(d,k,lo,hi,cast=float):
    try: v=cast(d.get(k))
    except (TypeError,ValueError): raise ValueError(f"{k} must be a number")
    if not lo<=v<=hi: raise ValueError(f"{k} must be between {lo} and {hi}")
    return v
@bp.post("/reviews/analyze")
@auth
def analyze_one():
    d=request.get_json(silent=True) or {}
    try:
        text=str(d.get("review_text","")).strip()
        if len(text)<5: raise ValueError("review_text too short")
        r=dict(text=text,rating=num(d,"rating",1,5,int),account_age=num(d,"account_age",0,100000,int),total_reviews=num(d,"total_reviews",0,100000,int),
               recent=num(d,"recent_reviews",0,10000,int),avg=num(d,"average_rating",1,5),verified=bool(d.get("verified_purchase")))
    except ValueError as e: return bad(str(e))
    res=run(r); c=conn(); rid=save(c,r,res,str(d.get("product_name",""))[:200],str(d.get("category",""))[:80],text,r["rating"]); c.commit()
    return jsonify(id=rid,**res)
@bp.post("/reviews/bulk-analyze")
@auth
def bulk():
    f=request.files.get("file")
    if not f or not f.filename.lower().endswith(".csv"): return bad("Upload a .csv file")
    try: df=pd.read_csv(io.BytesIO(f.read()))
    except Exception: return bad("Could not parse CSV")
    need=["Product_Name","Review_Text","Rating","Reviewer_ID","Account_Age","Total_Reviews","Verified_Purchase"]
    miss=[x for x in need if x not in df.columns]
    if miss: return bad(f"Missing columns: {miss}")
    if len(df)>500: return bad("Max 500 rows")
    out=[];c=conn()
    for i,x in df.iterrows():
        try:
            r=dict(text=str(x.Review_Text),rating=int(x.Rating),account_age=int(x.Account_Age),total_reviews=int(x.Total_Reviews),
                   recent=int(x.get("Recent_Reviews",0)),avg=float(x.get("Avg_Rating",x.Rating)),verified=str(x.Verified_Purchase).lower() in("1","yes","true","y"))
            if not 1<=r["rating"]<=5: raise ValueError
            res=run(r); save(c,r,res,str(x.Product_Name),"",r["text"],r["rating"])
            out.append(dict(row=i+2,Product_Name=x.Product_Name,Reviewer_ID=x.Reviewer_ID,Review_Text=r["text"],prediction=res["prediction"],confidence=res["confidence"],indicators="; ".join(res["indicators"])))
        except Exception: out.append(dict(row=i+2,error="Invalid row"))
    c.commit(); ok=[o for o in out if "error" not in o]
    return jsonify(results=out,summary=dict(total=len(out),genuine=sum(o["prediction"]=="GENUINE" for o in ok),suspicious=sum(o["prediction"]=="SUSPICIOUS" for o in ok),fake=sum(o["prediction"]=="FAKE" for o in ok),invalid=len(out)-len(ok)))
@bp.get("/reviews/history")
@auth
def history():
    q=f"%{request.args.get('q','')}%"; p=request.args.get("prediction")
    sql="SELECT id,product_name,review_text,prediction,confidence,created_at FROM reviews WHERE user_id=? AND (review_text LIKE ? OR product_name LIKE ?)"; a=[g.uid,q,q]
    if p: sql+=" AND prediction=?"; a.append(p.upper())
    return jsonify([dict(r) for r in conn().execute(sql+" ORDER BY id DESC LIMIT 500",a)])
@bp.get("/reviews/<int:i>")
@auth
def one(i):
    r=conn().execute("SELECT r.*,f.account_age,f.total_reviews,f.verified_purchase,f.recent_reviews,f.average_rating FROM reviews r LEFT JOIN reviewer_features f ON f.review_id=r.id WHERE r.id=? AND r.user_id=?",(i,g.uid)).fetchone()
    if not r: return bad("Not found",404)
    d=dict(r); d["details"]=json.loads(d["details"] or "{}"); return jsonify(d)
@bp.delete("/reviews/<int:i>")
@auth
def delete(i):
    c=conn(); cur=c.execute("DELETE FROM reviews WHERE id=? AND user_id=?",(i,g.uid)); c.commit()
    return jsonify(message="Deleted") if cur.rowcount else bad("Not found",404)
@bp.get("/dashboard/stats")
@auth
def stats():
    c=conn(); n=lambda p:c.execute("SELECT COUNT(*) FROM reviews WHERE user_id=?"+(" AND prediction=?" if p else ""),(g.uid,p) if p else (g.uid,)).fetchone()[0]
    return jsonify(total=n(None),genuine=n("GENUINE"),fake=n("FAKE"),suspicious=n("SUSPICIOUS"),model=status(),
        recent=[dict(r) for r in c.execute("SELECT id,product_name,prediction,confidence,created_at FROM reviews WHERE user_id=? ORDER BY id DESC LIMIT 5",(g.uid,))])
@bp.get("/analytics")
@auth
def analytics():
    c=conn(); q=lambda s:[dict(r) for r in c.execute(s,(g.uid,))]
    return jsonify(distribution=q("SELECT prediction name,COUNT(*) value FROM reviews WHERE user_id=? GROUP BY prediction"),
      by_category=q("SELECT COALESCE(NULLIF(category,''),'Uncategorised') category,prediction,COUNT(*) count FROM reviews WHERE user_id=? GROUP BY 1,2"),
      ratings=q("SELECT rating,COUNT(*) count FROM reviews WHERE user_id=? GROUP BY rating ORDER BY rating"),
      daily=q("SELECT DATE(created_at) day,COUNT(*) count FROM reviews WHERE user_id=? GROUP BY day ORDER BY day"),
      behaviour=q("SELECT r.prediction,ROUND(AVG(f.account_age),1) avg_account_age,ROUND(AVG(f.total_reviews),1) avg_total_reviews,ROUND(AVG(f.recent_reviews),1) avg_recent FROM reviews r JOIN reviewer_features f ON f.review_id=r.id WHERE r.user_id=? GROUP BY r.prediction"))
@bp.post("/support")
def support():
    d=request.get_json(silent=True) or {}; uid=None
    try: uid=ser().loads(request.headers.get("Authorization","").replace("Bearer ",""),max_age=86400)["uid"]
    except Exception: pass
    if not EMAIL.match(d.get("email","")) or len(d.get("subject",""))<3 or len(d.get("message",""))<10 or len(d.get("name",""))<2: return bad("Name, valid email, subject and message (10+ chars) required")
    c=conn(); c.execute("INSERT INTO support_tickets(user_id,name,email,subject,message) VALUES(?,?,?,?,?)",(uid,d["name"],d["email"],d["subject"],d["message"])); c.commit()
    return jsonify(message="Ticket submitted"),201
@bp.get("/public/stats")
def public_stats():
    c=conn(); n=lambda p:c.execute("SELECT COUNT(*) FROM reviews"+(" WHERE prediction=?" if p else ""),(p,) if p else ()).fetchone()[0]
    return jsonify(total=n(None),genuine=n("GENUINE"),fake=n("FAKE"),suspicious=n("SUSPICIOUS"),model=status(),accuracy=None)
