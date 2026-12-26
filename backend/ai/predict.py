"""Hybrid: fake_prob = 0.6*text_prob + 0.4*behaviour_prob. Text = BERT if fine-tuned model exists, else TF-IDF baseline (demo mode)."""
import os,joblib
from .feature_engineering import build,explain
from .preprocessing import clean,chunk,text_signals
SAVE=os.path.join(os.path.dirname(__file__),"saved"); W_TEXT,W_BEH=0.6,0.4
_c={}
def _load(n):
    p=f"{SAVE}/{n}"
    if n not in _c: _c[n]=joblib.load(p) if os.path.exists(p) else None
    return _c[n]
def status():
    bert=os.path.exists(f"{SAVE}/BERT_TRAINED")
    return {"text_engine":"BERT" if bert else "TF-IDF baseline (demo mode, not BERT)","bert_loaded":bert,"behaviour_model":_load("behaviour_rf.joblib") is not None}
def _bert_prob(text):
    import torch; from transformers import AutoTokenizer; from .model import BertReviewClassifier
    if "bert" not in _c:
        m=BertReviewClassifier(); m.load_state_dict(torch.load(f"{SAVE}/bert_classifier.pt",map_location="cpu")); m.eval(); _c["bert"]=(AutoTokenizer.from_pretrained("bert-base-uncased"),m)
    tok,m=_c["bert"]; ps=[]
    with torch.no_grad():
        for c in chunk(text):
            e=tok(c,truncation=True,max_length=256,return_tensors="pt"); ps.append(torch.softmax(m(e["input_ids"],e["attention_mask"]),1)[0,1].item())
    return sum(ps)/len(ps)
def analyze(text,rating,account_age,total_reviews,verified,recent,avg_rating):
    st=status(); t=clean(text); sig=text_signals(t); notes=[]
    if st["bert_loaded"]: tp=_bert_prob(t)
    else:
        b=_load("text_baseline.joblib")
        if b is None: raise RuntimeError("No model found. Run: python -m ai.train --data ../dataset/sample_demo_reviews.csv --skip-bert")
        v,lr=b; tp=float(lr.predict_proba(v.transform([t]))[0,1])
    rf=_load("behaviour_rf.joblib"); bp=float(rf.predict_proba(build(account_age,total_reviews,verified,recent,avg_rating,rating))[0,1])
    fp=W_TEXT*tp+W_BEH*bp
    if sig["exclamations"]>=3:notes.append("Excessive exclamation marks")
    if sig["words"]<6:notes.append("Very short review")
    notes+=explain(account_age,total_reviews,verified,recent,avg_rating,rating)
    label="FAKE" if fp>=0.65 else "SUSPICIOUS" if fp>=0.45 else "GENUINE"
    return {"prediction":label,"confidence":round(max(fp,1-fp)*100,1),"fake_probability":round(fp,3),"text_probability":round(tp,3),"behaviour_probability":round(bp,3),
      "text_engine":st["text_engine"],"indicators":notes,"note":"Indicators suggest suspicion; they are not proof of fraud."}
