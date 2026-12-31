const express = require("express");
const http = require("http");
const { Server } = require("socket.io");
const crypto = require("crypto");

const app = express();
const server = http.createServer(app);
const io = new Server(server, { cors: { origin: "*" } });
const rooms = new Map();
const waiting = [];

app.use(express.static("public"));
app.get("/health", (_req, res) => res.json({ ok: true, service: "Coin Hunter Multiplayer" }));

function code(){return crypto.randomBytes(3).toString("hex").toUpperCase()}
function roomInfo(r, id){
 const other=[...r.players].find(([pid])=>pid!==id);
 return {roomCode:r.code,players:r.players.size,opponentId:other?.[0]||null,opponentName:other?.[1].name||"Waiting…",opponentScore:other?.[1].score||0};
}
function broadcast(r){
 for(const [id] of r.players) io.to(id).emit("room-update",roomInfo(r,id));
}
function leave(socket){
 const r=rooms.get(socket.data.roomCode);if(!r)return;
 r.players.delete(socket.id);socket.leave(r.code);socket.data.roomCode=null;
 if(r.players.size===0)rooms.delete(r.code);
 else {for(const [id] of r.players)io.to(id).emit("opponent-left");broadcast(r)}
}
io.on("connection",socket=>{
 socket.on("create-room",()=>{
  leave(socket);let c;do{c=code()}while(rooms.has(c));
  const r={code:c,players:new Map(),started:false};r.players.set(socket.id,{name:"Player",score:0});rooms.set(c,r);socket.join(c);socket.data.roomCode=c;
  socket.emit("room-created",roomInfo(r,socket.id));
 });
 socket.on("join-room",({roomCode}={})=>{
  const c=String(roomCode||"").toUpperCase();const r=rooms.get(c);
  if(!r){socket.emit("room-error",{message:"Room not found. Check the code."});return}
  if(r.players.size>=2&&!r.players.has(socket.id)){socket.emit("room-error",{message:"This room is full."});return}
  leave(socket);r.players.set(socket.id,{name:"Player",score:0});socket.join(c);socket.data.roomCode=c;
  socket.emit("joined-room",roomInfo(r,socket.id));broadcast(r);
 });
 socket.on("quick-match",()=>{
  leave(socket);
  while(waiting.length){
   const otherId=waiting.shift(),other=io.sockets.sockets.get(otherId);
   if(other&&other.connected&&!other.data.roomCode){
    let c;do{c=code()}while(rooms.has(c));
    const r={code:c,players:new Map(),started:true};r.players.set(other.id,{name:"Player",score:0});r.players.set(socket.id,{name:"Player",score:0});rooms.set(c,r);
    other.join(c);socket.join(c);other.data.roomCode=c;socket.data.roomCode=c;
    other.emit("match-found",roomInfo(r,other.id));socket.emit("match-found",roomInfo(r,socket.id));broadcast(r);return;
   }
  }
  waiting.push(socket.id);socket.emit("notice",{message:"Searching for another player… Keep this page open."});
 });
 socket.on("score",({roomCode,score}={})=>{
  const r=rooms.get(String(roomCode||""));const p=r?.players.get(socket.id);if(!p)return;
  p.score=Math.max(0,Math.min(10000,Number(score)||0));
  for(const [id] of r.players)if(id!==socket.id)io.to(id).emit("opponent-score",{score:p.score});
 });
 socket.on("finish-game",({roomCode,score}={})=>{
  const r=rooms.get(String(roomCode||""));if(!r||!r.players.has(socket.id))return;
  const p=r.players.get(socket.id);p.score=Math.max(p.score,Number(score)||0);
  const entries=[...r.players.entries()];let winnerId=null;
  if(entries.length===2){if(entries[0][1].score!==entries[1][1].score)winnerId=entries[0][1].score>entries[1][1].score?entries[0][0]:entries[1][0]}
  for(const [id] of entries)io.to(id).emit("game-over",{winnerId,scores:entries.map(([pid,v])=>({playerId:pid,score:v.score}))});
 });
 socket.on("leave-room",()=>leave(socket));
 socket.on("disconnect",()=>{
  const i=waiting.indexOf(socket.id);if(i>=0)waiting.splice(i,1);
  leave(socket);
 });
});
const PORT=process.env.PORT||3000;
server.listen(PORT,()=>console.log(`Coin Hunter server listening on ${PORT}`));
