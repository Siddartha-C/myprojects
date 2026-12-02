from datetime import datetime
from typing import Optional
import os, json, re
from fastapi import FastAPI, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel, Field
from sqlalchemy import create_engine, Column, Integer, String, Text, DateTime, Float
from sqlalchemy.orm import declarative_base, sessionmaker
from sklearn.feature_extraction.text import TfidfVectorizer
from sklearn.linear_model import LogisticRegression
from sklearn.pipeline import Pipeline
from sklearn.model_selection import train_test_split
from sklearn.metrics import classification_report
import numpy as np

ROOT=os.path.dirname(__file__)
DB=os.getenv("DATABASE_URL","sqlite:///./emergency_calls.db")
engine=create_engine(DB, connect_args={"check_same_thread":False} if DB.startswith("sqlite") else {})
Session=sessionmaker(bind=engine, autoflush=False)
Base=declarative_base()

class Call(Base):
    __tablename__="calls"
    id=Column(Integer,primary_key=True,index=True)
    description=Column(Text,nullable=False)
    transcript=Column(Text,default="")
    duration=Column(Integer,default=0)
    location=Column(String,default="Not provided")
    language=Column(String,default="English")
    repeated_calls=Column(Integer,default=1)
    disconnected=Column(Integer,default=0)
    category=Column(String,default="Unknown")
    classification=Column(String,default="Requires Human Verification")
    confidence=Column(Float,default=0.0)
    urgency=Column(String,default="UNCONFIRMED")
    explanation=Column(Text,default="")
    human_decision=Column(String,default="Pending")
    created_at=Column(DateTime,default=datetime.utcnow)

class Decision(Base):
    __tablename__="decisions"
    id=Column(Integer,primary_key=True)
    call_id=Column(Integer,index=True)
    operator=Column(String,default="Demo Operator")
    decision=Column(String)
    notes=Column(Text,default="")
    created_at=Column(DateTime,default=datetime.utcnow)

Base.metadata.create_all(engine)
app=FastAPI(title="False Emergency Call Identification API",version="1.0.0",
 description="Hackathon demonstration only. AI supports human review; it never rejects calls.")
app.add_middleware(CORSMiddleware,allow_origins=["*"],allow_methods=["*"],allow_headers=["*"])

LABELS=["Potential Genuine Emergency","Possible Accidental Call","Incomplete / Unclear Call","Possible Prank or Misleading Call","Requires Human Verification"]
# Clearly synthetic, illustrative training examples; not representative operational data.
TRAIN=[
("There is a serious road accident and someone is injured, send ambulance","Potential Genuine Emergency"),
("My father is unconscious and not breathing, please help","Potential Genuine Emergency"),
("There is a fire in the kitchen and people are inside","Potential Genuine Emergency"),
("Someone is breaking into our house, we need police","Potential Genuine Emergency"),
("ನನಗೆ ತಕ್ಷಣ ಆಂಬುಲೆನ್ಸ್ ಬೇಕು, ಅಪಘಾತವಾಗಿದೆ","Potential Genuine Emergency"),
("ನಮ್ಮ ಮನೆಯಲ್ಲಿ ಬೆಂಕಿ ಕಾಣಿಸಿಕೊಂಡಿದೆ, ಸಹಾಯ ಬೇಕು","Potential Genuine Emergency"),
("Sorry my phone dialled emergency in my pocket, no help needed","Possible Accidental Call"),
("I accidentally pressed the emergency button, I am safe","Possible Accidental Call"),
("Phone was in my bag and called by mistake","Possible Accidental Call"),
("ಮಿಸ್ಟೇಕ್ ಆಗಿ ಕರೆ ಹೋಗಿದೆ, ಯಾವುದೇ ತುರ್ತು ಪರಿಸ್ಥಿತಿ ಇಲ್ಲ","Possible Accidental Call"),
("Hello hello","Incomplete / Unclear Call"),
("Call disconnected before caller explained the situation","Incomplete / Unclear Call"),
("I need help but cannot explain where I am","Incomplete / Unclear Call"),
("Caller was silent and line dropped immediately","Incomplete / Unclear Call"),
("Just joking there is no emergency, I made it up","Possible Prank or Misleading Call"),
("I am testing the emergency number as a prank","Possible Prank or Misleading Call"),
("Caller gives contradictory details and says it is a joke","Possible Prank or Misleading Call"),
("Unclear speech with background noise and no confirmed details","Requires Human Verification"),
("Caller is panicking and cannot answer questions","Requires Human Verification"),
("Child is crying and cannot explain what happened","Requires Human Verification"),
("ನನಗೆ ಭಯವಾಗುತ್ತಿದೆ, ಏನಾಗಿದೆ ಎಂದು ಹೇಳಲು ಆಗುತ್ತಿಲ್ಲ","Requires Human Verification"),
("Caller disconnected after saying accident, location unknown","Requires Human Verification"),
]
model=Pipeline([("tfidf",TfidfVectorizer(ngram_range=(1,2),min_df=1)),("clf",LogisticRegression(max_iter=1000,class_weight="balanced"))])
model.fit([x[0] for x in TRAIN],[x[1] for x in TRAIN])

class CallIn(BaseModel):
    description:str=Field(min_length=2,max_length=4000)
    transcript:str=""
    duration:int=Field(default=0,ge=0,le=86400)
    location:str="Not provided"
    language:str="English"
    repeated_calls:int=Field(default=1,ge=1,le=1000)
    disconnected:bool=False
    category:str="Unknown"

class DecisionIn(BaseModel):
    decision:str
    operator:str="Demo Operator"
    notes:str=""

def urgency_for(text, disconnected):
    t=text.lower()
    critical=["not breathing","unconscious","severe bleeding","fire","trapped","heart attack"," ಅಪಘಾತ","ಉಸಿರಾಡುತ್ತಿಲ್ಲ"]
    high=["accident","injured","threat","break","ಬೆಂಕಿ","ambulance","ಆಂಬುಲೆನ್ಸ್"]
    if any(k in t for k in critical): return "CRITICAL","Possible immediate threat-to-life indicators; urgent human assessment."
    if any(k in t for k in high): return "HIGH","Serious emergency indicators require prompt operator assessment."
    if disconnected: return "UNCONFIRMED","Caller disconnected; urgency cannot be established. Follow-up review required."
    if len(t.strip())<18: return "UNCONFIRMED","Insufficient information to assess urgency."
    return "MEDIUM","Potential concern reported; gather additional information."

def analyze(data):
    text=(data.description+" "+data.transcript).strip()
    probs=model.predict_proba([text])[0]
    idx=int(np.argmax(probs)); label=model.classes_[idx]; conf=float(probs[idx])
    # Safety override: ambiguous, short, disconnected or very low confidence stays human review.
    if data.disconnected or len(text)<24 or conf<0.42:
        label="Requires Human Verification"
    urgency,reason=urgency_for(text,data.disconnected)
    indicators=[]
    if data.disconnected: indicators.append("Call disconnected before assessment completed")
    if data.repeated_calls>1: indicators.append(f"{data.repeated_calls} related/repeated calls reported; may indicate ongoing incident")
    if len(text)<40: indicators.append("Limited caller information")
    if data.language.lower().startswith("kann"): indicators.append("Kannada input: preserve original wording and confirm meaning with caller/operator")
    if not indicators: indicators.append("Review transcript and caller-provided context")
    questions=["What happened?","Where are you now?","Is anyone injured or in immediate danger?","Can you safely stay on the line?"]
    if urgency=="CRITICAL": questions=["What is the exact location?","How many people are injured or in danger?","Is the scene safe for responders?"]
    return {"classification":label,"confidence":round(conf*100,1),"urgency":urgency,
            "urgency_reason":reason,"explanation":f"Text model suggested '{model.classes_[idx]}'. Final display applies conservative human-review safeguards. This is not proof of caller intent.",
            "indicators":indicators,"follow_up_questions":questions,
            "safety_notice":"AI output is advisory only. Do not reject, disconnect, block, or deprioritize a caller based on this result."}

@app.get("/")
def root(): return {"name":"False Emergency Call Identification","status":"running","mode":"synthetic hackathon demo"}
@app.get("/api/health")
def health(): return {"status":"ok","model":"TF-IDF + Logistic Regression","data":"synthetic illustrative examples"}
@app.post("/api/analyze")
def analyze_call(data:CallIn):
    return analyze(data)
@app.post("/api/calls")
def create_call(data:CallIn):
    result=analyze(data); db=Session()
    row=Call(description=data.description,transcript=data.transcript,duration=data.duration,location=data.location,
      language=data.language,repeated_calls=data.repeated_calls,disconnected=int(data.disconnected),category=data.category,
      classification=result["classification"],confidence=result["confidence"],urgency=result["urgency"],explanation=result["explanation"])
    db.add(row); db.commit(); db.refresh(row); db.close()
    return {"id":row.id,**result,"created_at":row.created_at.isoformat()}
@app.get("/api/calls")
def list_calls():
    db=Session(); rows=db.query(Call).order_by(Call.created_at.desc()).limit(100).all()
    out=[{"id":r.id,"description":r.description,"location":r.location,"classification":r.classification,"confidence":r.confidence,"urgency":r.urgency,"human_decision":r.human_decision,"created_at":r.created_at.isoformat()} for r in rows]
    db.close(); return out
@app.get("/api/calls/{call_id}")
def get_call(call_id:int):
    db=Session(); r=db.query(Call).filter(Call.id==call_id).first(); db.close()
    if not r: raise HTTPException(404,"Call not found")
    return {"id":r.id,"description":r.description,"transcript":r.transcript,"location":r.location,"classification":r.classification,"confidence":r.confidence,"urgency":r.urgency,"human_decision":r.human_decision}
@app.post("/api/operator-decision/{call_id}")
def operator_decision(call_id:int,data:DecisionIn):
    db=Session(); r=db.query(Call).filter(Call.id==call_id).first()
    if not r: db.close(); raise HTTPException(404,"Call not found")
    r.human_decision=data.decision
    db.add(Decision(call_id=call_id,operator=data.operator,decision=data.decision,notes=data.notes))
    db.commit(); db.close()
    return {"saved":True,"call_id":call_id,"human_decision":data.decision}
@app.get("/api/audit-logs")
def audit_logs():
    db=Session(); rows=db.query(Decision).order_by(Decision.created_at.desc()).limit(100).all()
    out=[{"id":r.id,"call_id":r.call_id,"operator":r.operator,"decision":r.decision,"notes":r.notes,"created_at":r.created_at.isoformat()} for r in rows]
    db.close(); return out
@app.get("/api/analytics")
def analytics():
    db=Session(); rows=db.query(Call).all(); db.close()
    total=len(rows); counts={}
    for r in rows: counts[r.classification]=counts.get(r.classification,0)+1
    return {"total_calls":total,"classifications":counts,"review_required":counts.get("Requires Human Verification",0),
      "potential_genuine":counts.get("Potential Genuine Emergency",0),"demo_notice":"Counts reflect records entered into this local prototype only."}
@app.get("/api/simulator/scenarios")
def scenarios():
    return [
      {"id":"A","title":"Road accident – injured person","description":"There is a road accident near the bus stand. Two people are injured and one is bleeding. Please send an ambulance.","location":"Mysuru City Bus Stand","language":"English","duration":42,"repeated_calls":1,"disconnected":False,"category":"Medical"},
      {"id":"B","title":"Accidental pocket dial","description":"Sorry, my phone dialled emergency in my pocket. I am safe and there is no emergency.","location":"Demo location – Mysuru","language":"English","duration":18,"repeated_calls":1,"disconnected":False,"category":"Unknown"},
      {"id":"C","title":"Child unable to explain","description":"A child is crying and cannot explain what happened. The line is noisy and the location is unclear.","location":"Not confirmed","language":"English","duration":24,"repeated_calls":1,"disconnected":False,"category":"Unknown"},
      {"id":"D","title":"Possible prank-like statement","description":"Caller says there is an emergency but later says they were joking and gives inconsistent details.","location":"Not confirmed","language":"English","duration":35,"repeated_calls":1,"disconnected":False,"category":"Unknown"},
      {"id":"E","title":"Disconnected after accident report","description":"Caller said there was an accident and then the call disconnected before providing the exact location.","location":"Location required","language":"English","duration":9,"repeated_calls":1,"disconnected":True,"category":"Road accident"},
      {"id":"F","title":"Kannada medical emergency","description":"ನನಗೆ ತಕ್ಷಣ ಆಂಬುಲೆನ್ಸ್ ಬೇಕು, ಅಪಘಾತವಾಗಿದೆ. ಒಬ್ಬರಿಗೆ ಗಾಯವಾಗಿದೆ.","location":"Demo location – Mysuru","language":"Kannada","duration":31,"repeated_calls":1,"disconnected":False,"category":"Medical"},
      {"id":"G","title":"Panic and unclear communication","description":"Caller is frightened, breathing rapidly and unable to clearly describe the situation. Background noise is high.","location":"Not confirmed","language":"English","duration":27,"repeated_calls":2,"disconnected":False,"category":"Unknown"}
    ]
