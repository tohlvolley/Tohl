// A live session ends with the host. No photos or invitations in persistent storage.
export class PanelRoom {
  constructor(ctx) {
    this.ctx = ctx;
    this.clients = new Map();
  }

  async fetch(request) {
    if (request.method === 'POST' && new URL(request.url).pathname === '/create') {
      const host = crypto.randomUUID();
      this.key = host;
      // The object can be evicted before the host connects.
      await this.ctx.storage.put('key', host);
      await this.ctx.storage.setAlarm(Date.now() + 4 * 3600000);
      return Response.json({host});
    }
    this.key ??= await this.ctx.storage.get('key');
    if (!this.key || this.clients.size >= 20) return new Response('Unavailable',{status:404});
    const [client, socket] = Object.values(new WebSocketPair());
    socket.accept();
    this.clients.set(socket, null);
    const timeout = setTimeout(() => socket.close(1008,'Login timeout'), 10000);
    socket.addEventListener('message', e => {
      try {
        if (typeof e.data !== 'string' || e.data.length > (socket === this.host ? 900000 : 512)) throw Error();
        const msg = JSON.parse(e.data);
        if (this.clients.get(socket) === null) {
          clearTimeout(timeout);
          if (msg.key === this.key && !this.host) {
            this.host = socket;
            this.clients.set(socket, -1);
            this.keys = Array.from({length:6}, () => crypto.randomUUID());
            this.send(socket, {keys:this.keys});
          } else {
            const seat = this.keys?.indexOf(msg.key) ?? -1;
            if (seat < 0 || !this.host) throw Error();
            for (const [old, n] of this.clients) if (seat === n) {
              this.clients.delete(old);
              old.close(4001,'Replaced');
            }
            this.clients.set(socket, seat);
            this.send(socket, {seat});
            if (this.state) this.send(socket, this.state);
            this.presence();
          }
          return;
        }
        const seat = this.clients.get(socket);
        if (seat === undefined) return;
        if (seat === -1 && msg.type === 'state') {
          // Ignore in-flight hints after the first buzz has won this epoch.
          if (this.locked === msg.epoch && msg.phase === 'open') return;
          this.state = msg;
          for (const [peer,n] of this.clients) if (n >= 0 && n !== null) this.send(peer,msg);
        } else if (msg.type === 'pick' && this.state?.phase === 'board' &&
                   seat === this.state.chooser && msg.epoch === this.state.epoch &&
                   Number.isInteger(msg.index) && msg.index >= 0 &&
                   this.state.board?.[Math.floor(msg.index / 5)]?.used[msg.index % 5] === false) {
          this.send(this.host, {pick:msg.index,epoch:msg.epoch});
        } else if (msg.type === 'buzz' && this.state?.phase === 'open' &&
                   msg.epoch === this.state.epoch && this.locked !== msg.epoch) {
          const i = seat === -1 ? msg.seat : seat;
          if (!Number.isInteger(i) || !this.state.teams[i] || this.state.teams[i].out) return;
          this.locked = msg.epoch;
          this.send(this.host, {buzz:i,epoch:msg.epoch});
        }
      } catch { socket.close(1008,'Invalid message'); }
    });
    socket.addEventListener('close', () => {
      clearTimeout(timeout);
      this.clients.delete(socket);
      if (socket === this.host) this.end();
      else this.presence();
    });
    return new Response(null,{status:101,webSocket:client});
  }

  send(ws, data) {
    if (ws?.readyState === 1) ws.send(JSON.stringify(data));
  }

  presence() {
    this.send(this.host,{online:[...this.clients.values()].filter(n => n !== null && n >= 0)});
  }

  alarm() { return this.end(); }

  async end() {
    this.key = this.host = this.keys = this.state = null;
    for (const peer of this.clients.keys()) peer.close(4000,'Room closed');
    this.clients.clear();
    await this.ctx.storage.deleteAll();
  }
}
