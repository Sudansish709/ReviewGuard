"""python -m ai.train --data ../dataset/sample_demo_reviews.csv [--skip-bert]"""
import argparse,os,joblib,pandas as pd
from sklearn.ensemble import RandomForestClassifier
from sklearn.feature_extraction.text import TfidfVectorizer
from sklearn.linear_model import LogisticRegression
from sklearn.model_selection import train_test_split
from sklearn.metrics import classification_report
from .feature_engineering import FEATURES
from .preprocessing import clean
SAVE=os.path.join(os.path.dirname(__file__),"saved"); os.makedirs(SAVE,exist_ok=True)
def prep(df):
    d=df.copy(); d["account_age"]=d.Account_Age; d["total_reviews"]=d.Total_Reviews; d["verified_purchase"]=d.Verified_Purchase
    d["recent_reviews"]=d.Recent_Reviews; d["average_rating"]=d.Avg_Rating; d["rating_deviation"]=(d.Rating-d.Avg_Rating).abs(); return d
def train_behaviour(df):
    tr,te=train_test_split(prep(df),test_size=0.2,stratify=df.Label,random_state=42)
    rf=RandomForestClassifier(200,random_state=42).fit(tr[FEATURES].values,tr.Label)
    print("BEHAVIOUR RF\n",classification_report(te.Label,rf.predict(te[FEATURES].values))); joblib.dump(rf,f"{SAVE}/behaviour_rf.joblib")
def train_baseline_text(df):
    tr,te=train_test_split(df,test_size=0.2,stratify=df.Label,random_state=42)
    v=TfidfVectorizer(ngram_range=(1,2)); lr=LogisticRegression(max_iter=500).fit(v.fit_transform(tr.Review_Text.map(clean)),tr.Label)
    print("TF-IDF BASELINE (NOT BERT)\n",classification_report(te.Label,lr.predict(v.transform(te.Review_Text.map(clean))))); joblib.dump((v,lr),f"{SAVE}/text_baseline.joblib")
def train_bert(df,epochs=2,bs=16):
    import torch; from transformers import AutoTokenizer; from .model import BertReviewClassifier
    tok=AutoTokenizer.from_pretrained("bert-base-uncased"); dev="cuda" if torch.cuda.is_available() else "cpu"
    tr,te=train_test_split(df,test_size=0.2,stratify=df.Label,random_state=42); m=BertReviewClassifier().to(dev); opt=torch.optim.AdamW(m.parameters(),lr=2e-5)
    def batches(d):
        for i in range(0,len(d),bs):
            b=d.iloc[i:i+bs]; e=tok([clean(t) for t in b.Review_Text],truncation=True,max_length=256,padding=True,return_tensors="pt")
            yield e["input_ids"].to(dev),e["attention_mask"].to(dev),torch.tensor(b.Label.values).to(dev)
    for ep in range(epochs):
        m.train()
        for ids,am,y in batches(tr.sample(frac=1,random_state=ep)):
            loss=torch.nn.functional.cross_entropy(m(ids,am),y); opt.zero_grad(); loss.backward(); opt.step()
        print("epoch",ep,"loss",float(loss))
    m.eval(); Pr=[]
    with torch.no_grad():
        for ids,am,y in batches(te): Pr+=m(ids,am).argmax(1).tolist()
    print("BERT\n",classification_report(te.Label,Pr)); torch.save(m.state_dict(),f"{SAVE}/bert_classifier.pt"); open(f"{SAVE}/BERT_TRAINED","w").write("ok")
if __name__=="__main__":
    a=argparse.ArgumentParser(); a.add_argument("--data",required=True); a.add_argument("--skip-bert",action="store_true"); a=a.parse_args()
    d=pd.read_csv(a.data); train_behaviour(d); train_baseline_text(d)
    if not a.skip_bert: train_bert(d)
