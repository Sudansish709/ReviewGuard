import random,numpy as np,pandas as pd
random.seed(1); np.random.seed(1)
gen=["Battery lasts two days and the screen is sharp, though the charger feels flimsy.","Arrived late but works as described. Zipper stuck once after a week.","Decent for the price. Sound is okay, bass is weak compared to my old pair.","Used it for a month: fit is true to size, stitching is fine, color faded slightly."]
fake=["Best product ever!!! Amazing, perfect, must buy, five stars, highly recommend!!!","Absolutely love it, life changing, everyone should buy this right now, 100% perfect!","Great great great. Awesome quality. Best seller. Buy now, you will not regret!!!","Wow superb product, amazing amazing, perfect in every way, top quality!!!"]
rows=[]
for i in range(300):
    f=i%2
    rows.append(dict(Product_Name=f"Item {i%12}",Review_Text=random.choice(fake if f else gen),Rating=random.choice([5,5,5,4]) if f else random.choice([2,3,3,4,4,5]),Reviewer_ID=f"U{i}",
      Account_Age=int(np.random.exponential(20 if f else 600))+1,Total_Reviews=int(np.random.exponential(2 if f else 15)),Verified_Purchase=int(random.random()<(0.25 if f else 0.85)),
      Recent_Reviews=int(np.random.poisson(8 if f else 1)),Avg_Rating=round(random.uniform(4.6,5) if f else random.uniform(2.8,4.4),2),Label=f))
df=pd.DataFrame(rows); df.to_csv("sample_demo_reviews.csv",index=False)
df.drop(columns=["Label","Recent_Reviews","Avg_Rating"]).head(20).to_csv("bulk_upload_test.csv",index=False)
print("dataset ready (SYNTHETIC demo data)")
