import 'dotenv/config';
import express from 'express';
import cors from 'cors';
import helmet from 'helmet';
import rateLimit from 'express-rate-limit';
import crypto from 'node:crypto';
import { z } from 'zod';

const app=express();
app.use(helmet({crossOriginResourcePolicy:false}));
app.use(cors({origin:true}));
app.use(express.json({limit:'20kb'}));
app.use('/api/',rateLimit({windowMs:60_000,max:90,standardHeaders:true,legacyHeaders:false}));
const PORT=Number(process.env.PORT||4000);
const DEMO_OTP=process.env.DEMO_OTP||'246810';
const OTP_TTL=Number(process.env.OTP_TTL_SECONDS||300)*1000;
const CHALLENGE_TTL=Number(process.env.RHYTHM_CHALLENGE_TTL_SECONDS||180)*1000;
const COOLDOWN=Number(process.env.RESEND_COOLDOWN_SECONDS||15)*1000;
const sessions=new Map(), challenges=new Map(), events=[];
const hash=s=>crypto.createHash('sha256').update(String(s)).digest('hex');
function log(type,detail=''){events.push({type,detail,at:Date.now()});if(events.length>500)events.shift()}
function sessionOf(id){const s=sessions.get(id);if(!s||s.expiresAt<Date.now())return null;return s}
const phoneSchema=z.string().regex(/^\d{10}$/);
const idSchema=z.string().min(10).max(100);
app.get('/api/health',(req,res)=>res.json({status:'online',product:'RIDDLEOTP AI',mode:'demo'}));
app.post('/api/auth/start',(req,res)=>{
 const parsed=z.object({phone:phoneSchema}).safeParse(req.body);if(!parsed.success)return res.status(400).json({error:'A ten-digit path is needed to reach the messenger.'});
 const sessionId=crypto.randomUUID(),otp=DEMO_OTP;
 sessions.set(sessionId,{phone:parsed.data.phone,otpHash:hash(otp),otpExpiresAt:Date.now()+OTP_TTL,expiresAt:Date.now()+30*60_000,verified:false,lastResendAt:0,resendCount:0,failedAttempts:0});
 log('initial_otp_issued');
 res.json({sessionId,demoOtp:otp,expiresIn:OTP_TTL/1000,riddle:'A silver bird has crossed the night. Which six small stars arrived in flight?'});
});
app.post('/api/rhythm/challenge',(req,res)=>{
 const parsed=z.object({sessionId:idSchema,mode:z.enum(['classic','rapid','custom']).default('classic')}).safeParse(req.body);
 if(!parsed.success)return res.status(400).json({error:'The gate cannot read this traveller. Which session key is missing?'});
 const s=sessionOf(parsed.data.sessionId);if(!s)return res.status(401).json({error:'The traveller has left the station. Which session must begin again?'});
 if(s.verified)return res.status(409).json({error:'The lock is already open. Why knock again?'});
 if(s.resendCount>=3)return res.status(429).json({error:'Three messengers have already crossed the sky. Why summon another?'});
 const challengeId=crypto.randomUUID();
 challenges.set(challengeId,{sessionId:parsed.data.sessionId,mode:parsed.data.mode,createdAt:Date.now(),used:false});
 log('rhythm_challenge_created',parsed.data.mode);
 res.json({challengeId,requiredTaps:4,expiresIn:CHALLENGE_TTL/1000,mode:parsed.data.mode});
});
app.post('/api/rhythm/resend',(req,res)=>{
 const parsed=z.object({sessionId:idSchema,challengeId:idSchema,taps:z.array(z.number().min(0).max(600000)).length(4)}).safeParse(req.body);
 if(!parsed.success)return res.status(400).json({error:'Four beats are missing from the melody. Which note did you forget?'});
 const {sessionId,challengeId,taps}=parsed.data,s=sessionOf(sessionId),c=challenges.get(challengeId);
 if(!s||!c||c.sessionId!==sessionId)return res.status(401).json({error:'The rhythm has no matching doorway. Which key belongs to this gate?'});
 if(c.used)return res.status(409).json({error:'This melody has already opened its door. Why play it twice?'});
 if(Date.now()-c.createdAt>CHALLENGE_TTL)return res.status(410).json({error:'The music faded before the door opened. Which new rhythm will you play?'});
 if(s.verified)return res.status(409).json({error:'The lock is already open. Why knock again?'});
 if(Date.now()-s.lastResendAt<COOLDOWN)return res.status(429).json({error:'The clock is still humming. How many moments remain before another knock?'});
 if(taps.length!==4||taps[0]!==0||taps.some((t,i)=>i>0&&t<=taps[i-1]))return res.status(400).json({error:'The beats arrived out of order. Can you find a steadier rhythm?'});
 const intervals=taps.slice(1).map((t,i)=>t-taps[i]);
 if(intervals.some(ms=>ms<70)||taps[3]>60000)return res.status(400).json({error:'The melody moved too quickly or too slowly. Can you find its natural tempo?'});
 c.used=true;s.lastResendAt=Date.now();s.resendCount++;
 // Demo mode reuses the demo OTP; a production SMS provider would issue a new code.
 s.otpHash=hash(DEMO_OTP);s.otpExpiresAt=Date.now()+OTP_TTL;
 log('rhythm_resend_approved',`taps=${taps.length}`);
 res.json({ok:true,demoOtp:DEMO_OTP,riddle:'Four beats have awakened the messenger. Which secret now waits at your door?',resendCount:s.resendCount});
});
app.post('/api/auth/verify',(req,res)=>{
 const parsed=z.object({sessionId:idSchema,otp:z.string().regex(/^\d{6}$/)}).safeParse(req.body);
 if(!parsed.success)return res.status(400).json({error:'Six stars are needed to test the key. Which digit is missing?'});
 const s=sessionOf(parsed.data.sessionId);if(!s)return res.status(401).json({error:'The session has drifted beyond the horizon. Which new journey shall begin?'});
 if(s.verified)return res.json({ok:true,riddle:'The lock remembers your footsteps. What remains to prove?'});
 if(s.otpExpiresAt<Date.now())return res.status(410).json({error:'The secret has dissolved with time. Which fresh messenger will you summon?'});
 if(s.failedAttempts>=5)return res.status(429).json({error:'Five knocks have stirred the guardian. Why not let the gate rest?'});
 if(hash(parsed.data.otp)!==s.otpHash){s.failedAttempts++;log('verification_failed');return res.status(400).json({error:'The key met the lock, yet would not stay. Which digit wandered away?'})}
 s.verified=true;log('verification_success');res.json({ok:true,riddle:'The lock has smiled, the stars align. Which secret now is yours to find?'});
});
app.get('/api/analytics',(req,res)=>{
 const count=t=>events.filter(e=>e.type===t).length;
 const now=Date.now(),bins=Array.from({length:8},(_,i)=>{const start=now-(7-i)*60*60_000;const end=start+60*60_000;return {label:new Date(start).toLocaleTimeString([],{hour:'2-digit'}),events:events.filter(e=>e.at>=start&&e.at<end).length}});
 const issued=count('initial_otp_issued'),resends=count('rhythm_resend_approved'),success=count('verification_success'),failed=count('verification_failed'),created=count('rhythm_challenge_created');
 res.json({totalRequests:issued+resends,successfulVerifications:success,failedAttempts:failed,rhythmCompletionRate:created?Math.round(resends/created*100):0,timeline:bins,recentEvents:events.slice(-20).reverse().map(e=>({type:e.type,at:new Date(e.at).toISOString()}))});
});
app.use((err,req,res,next)=>{console.error(err);res.status(500).json({error:'A cloud has crossed the signal. Which path will clear the sky?'})});
app.listen(PORT,()=>console.log(`RIDDLEOTP AI API listening on http://localhost:${PORT}`));
