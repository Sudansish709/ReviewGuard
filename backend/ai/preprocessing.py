import re
def clean(text):
    text=re.sub(r"<[^>]+>"," ",text or "")
    return re.sub(r"\s+"," ",text).strip()
def chunk(text,max_len=256,stride=64):
    w=clean(text).split(); out=[]; i=0
    while True:
        out.append(" ".join(w[i:i+max_len])); i+=max_len-stride
        if i>=len(w):break
    return out
def text_signals(text):
    t=clean(text); caps=sum(c.isupper() for c in t)/max(len(t),1)
    return {"exclamations":t.count("!"),"caps_ratio":round(caps,3),"words":len(t.split())}
