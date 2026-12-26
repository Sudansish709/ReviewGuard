import numpy as np
FEATURES=["account_age","total_reviews","verified_purchase","recent_reviews","average_rating","rating_deviation"]
def build(account_age,total_reviews,verified,recent,avg_rating,rating):
    return np.array([[account_age,total_reviews,int(verified),recent,avg_rating,abs(rating-avg_rating)]],dtype=float)
def explain(account_age,total_reviews,verified,recent,avg_rating,rating):
    n=[]
    if account_age<30:n.append(f"Very new account ({account_age} days)")
    if total_reviews<3:n.append("Few previous reviews")
    if not verified:n.append("Not a verified purchase")
    if recent>=5:n.append(f"{recent} reviews posted recently (burst activity)")
    if avg_rating>=4.7:n.append("Reviewer almost always gives top ratings")
    return n
