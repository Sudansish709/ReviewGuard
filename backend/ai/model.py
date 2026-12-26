import torch,torch.nn as nn
from transformers import AutoModel
class BertReviewClassifier(nn.Module):
    def __init__(self,name="bert-base-uncased"):
        super().__init__(); self.bert=AutoModel.from_pretrained(name); self.drop=nn.Dropout(0.2); self.head=nn.Linear(self.bert.config.hidden_size,2)
    def forward(self,input_ids,attention_mask):
        o=self.bert(input_ids=input_ids,attention_mask=attention_mask).last_hidden_state[:,0]
        return self.head(self.drop(o))
