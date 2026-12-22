const express = require('express');
const http = require('http');
const { Server } = require('socket.io');
const path = require('path');
const app = express();
const server = http.createServer(app);
const io = new Server(server);
app.use(express.static(__dirname));
app.get('/', (req,res)=>res.sendFile(path.join(__dirname,'index.html')));
let waiting = null;
let online = 0;
io.on('connection', (socket)=>{
  online++;
  io.emit('online', online);
  if(waiting && waiting.id !== socket.id){
    let partner = waiting; waiting = null;
    socket.partner = partner.id; partner.partner = socket.id;
    socket.emit('paired'); partner.emit('paired');
  } else { waiting = socket; socket.emit('waiting'); }
  socket.on('message', (msg)=>{
    if(!msg || !msg.trim()) return;
    let clean = msg.replace(/(017|018|019|013|015|016)\d{8}/g,'****');
    if(socket.partner){ io.to(socket.partner).emit('message', clean); }
  });
  // Typing - নতুন, এইটাই Typing দেখাইবো
  socket.on('typing', ()=>{
    if(socket.partner){ io.to(socket.partner).emit('typing'); }
  });
  // Report - নতুন
  socket.on('report', (reason)=>{
    console.log('Reported:', reason, 'by', socket.id);
  });
  socket.on('next', ()=>{
    let pId = socket.partner;
    if(pId){ let p = io.sockets.sockets.get(pId); if(p){ p.partner=null; p.emit('partner-left'); } socket.partner=null; }
    if(waiting && waiting.id !== socket.id){
      let partner = waiting; waiting=null;
      socket.partner=partner.id; partner.partner=socket.id;
      socket.emit('paired'); partner.emit('paired');
    } else { waiting=socket; socket.emit('waiting'); }
  });
  socket.on('disconnect', ()=>{
    online--; io.emit('online', online);
    if(waiting && waiting.id===socket.id) waiting=null;
    if(socket.partner){ let p = io.sockets.sockets.get(socket.partner); if(p){ p.partner=null; p.emit('partner-left'); } }
  });
});
const PORT = process.env.PORT || 3000;
server.listen(PORT, ()=>console.log('Live on '+PORT));
