'use strict';
const panelNet = (() => {
  let socket, epoch = 0, previous, seat, online = [];
  const connected = () => socket?.readyState === WebSocket.OPEN;
  const send = data => { if (connected()) socket.send(JSON.stringify(data)); };

  // Flatten the revealed frame locally. Never send the image file or hidden tiles.
  function snapshot() {
    const photo = $('photo');
    if (photo.hidden || !photo.naturalWidth || !photo.complete) return '';
    const canvas = document.createElement('canvas');
    const w = canvas.width = 960, h = canvas.height = 600;
    const ctx = canvas.getContext('2d');
    const mode = deck[index].mode;
    const amount = 1 - step / 10;
    const scale = Math.min(w / photo.naturalWidth, h / photo.naturalHeight) *
      (mode === 'zoom' ? 1 + amount * 5 : 1);
    const width = photo.naturalWidth * scale, height = photo.naturalHeight * scale;
    ctx.fillStyle = '#030a17';
    ctx.fillRect(0,0,w,h);
    let source = photo;
    if (mode === 'blur' && amount) {
      if ('filter' in ctx) ctx.filter = 'blur(' + amount * w / 20 + 'px)';
      else {
        // Downsample before sending on browsers without canvas blur.
        source = document.createElement('canvas');
        source.width = Math.max(1, Math.round(width / (amount * 80)));
        source.height = Math.max(1, Math.round(height / (amount * 80)));
        source.getContext('2d').drawImage(photo,0,0,source.width,source.height);
      }
    }
    ctx.drawImage(source,(w-width)/2,(h-height)/2,width,height);
    ctx.filter = 'none';
    const cols = Number($('size').value);
    const dx = w / cols, dy = h / cols;
    ctx.font = 'bold 34px sans-serif';
    ctx.textAlign = 'center';
    Array.from($('mask').children).forEach((tile,i) => {
      if (tile.dataset.open) return;
      const x = i % cols * dx, y = Math.floor(i / cols) * dy;
      ctx.fillStyle = '#14488b';
      ctx.fillRect(x,y,dx,dy);
      ctx.strokeStyle = '#76b5ef';
      ctx.strokeRect(x,y,dx,dy);
      ctx.fillStyle = 'white';
      ctx.fillText(i+1,x+dx/2,y+dy/2+12);
    });
    return canvas.toDataURL('image/jpeg',0.74);
  }

  function sync() {
    if (!connected() || seat !== undefined || !teams || $('game').hidden) return;
    if (['board','open'].includes(phase) && previous !== phase) epoch++;
    previous = phase;
    if (socket.bufferedAmount > 150000 && phase === 'open' && step > 0 && step < 10 && continuous()) return;
    send({type:'state',epoch,phase,teams,image:snapshot(),
      chooser, board:phase === 'board' ? boardData() : null,
      info:$('round').textContent + '　' + (phase === 'end' ? $('champion').textContent : $('status').textContent)});
  }

  function show(data) {
    if (data.seat !== undefined) seat = data.seat;
    if (data.type !== 'state') return;
    epoch = data.epoch;
    const team = data.teams[seat];
    $('guestBoard').hidden = !data.board;
    $('push').hidden = !!data.board || data.phase === 'end' || data.phase === 'result';
    $('scores').hidden = !!data.board;
    $('waiting').hidden = !!data.board || !!data.image || data.phase === 'end';
    $('waiting').textContent = data.phase === 'ready' ? 'まもなく出題です' :
      data.phase === 'result' ? '解答終了' : '司会者の読み上げをお聞きください';
    if (data.board) drawBoard($('guestBoard'),data.board,
      seat === data.chooser ? index => send({type:'pick',epoch,index}) : null);
    $('seat').textContent = team?.name || '待機中';
    $('info').textContent = data.info;
    $('screen').hidden = !data.image;
    if (data.image) $('screen').src = data.image;
    else $('screen').removeAttribute('src');
    $('scores').textContent = data.teams.map(t => t.name + ' ' + t.points + '匙').join(' ／ ');
    $('push').disabled = !team || team.out || data.phase !== 'open';
    $('push').textContent = team?.out && data.phase === 'open' ? 'この問題はお休み' : '早押し！';
  }

  function invite(keys, server, id) {
    const rows = keys.slice(0, Number($('count').value)).map((key,i) => {
      const row = document.createElement('div');
      const field = document.createElement('input');
      field.readOnly = true;
      field.value = location.href.split('#')[0] + '#' + new URLSearchParams({server,id,key});
      field.onclick = () => field.select();
      const copy = button('コピー', async () => {
        try {
          await navigator.clipboard.writeText(field.value);
          copy.textContent = 'コピー済み';
        } catch { field.select(); }
      });
      row.append('第' + (i+1) + '組',field,copy);
      return row;
    });
    $('links').replaceChildren(...rows,button('部屋を閉じる',close));
  }

  function close() {
    socket?.close();
    socket = undefined;
    if (!$('links')) return;
    $('links').replaceChildren();
    $('network').textContent = '';
    $('count').disabled = $('create').disabled = false;
  }

  function connect(server,id,key,guest) {
    const url = new URL('/api/panel/' + id,server);
    url.protocol = url.protocol === 'https:' ? 'wss:' : 'ws:';
    const ws = socket = new WebSocket(url);
    $('network').textContent = '接続中…';
    ws.onopen = () => ws.send(JSON.stringify({key}));
    ws.onmessage = e => {
      if (socket !== ws) return;
      const data = JSON.parse(e.data);
      if (guest) {
        $('network').textContent = '接続済み';
        return show(data);
      }
      if (data.keys) {
        invite(data.keys,server,id);
        online = [];
        sync();
      }
      if (data.online) online = data.online;
      $('network').textContent = 'オンライン参加中　' + (online.map(n => (n+1)+'組').join('・') || '参加待ち');
      if (data.pick !== undefined && data.epoch === epoch) choose(data.pick);
      if (data.buzz !== undefined && data.epoch === epoch) buzz(data.buzz,true);
    };
    ws.onclose = () => {
      if (socket !== ws) return;
      close();
      $('network').textContent = '接続が切れました。部屋とサーバーを確認してください。';
      $('push').disabled = true;
      $('retry').hidden = !guest;
    };
  }

  function init() {
    $('photo').onload = sync;
    const params = new URLSearchParams(location.hash.slice(1));
    if (params.has('key')) {
      $('setup').remove();
      $('game').remove();
      document.querySelector('header a').remove();
      $('push').hidden = true;
      $('guest').hidden = false;
      $('retry').onclick = () => location.reload();
      $('push').onclick = () => {
        $('push').disabled = true;
        send({type:'buzz',epoch});
      };
      try { connect(params.get('server'),params.get('id'),params.get('key'),true); }
      catch { $('network').textContent = '招待リンクを確認してください。'; }
      return;
    }
    $('setup').hidden = false;
    $('create').onclick = async () => {
      $('count').disabled = $('create').disabled = true;
      try {
        const server = new URL($('server').value).origin;
        const res = await fetch(server + '/api/panel',{method:'POST'});
        if (!res.ok) throw Error();
        const {id,host} = await res.json();
        connect(server,id,host,false);
      } catch {
        close();
        $('network').textContent = '部屋を作れませんでした。対応サーバーのURLを確認してください。';
      }
    };
  }
  return {init,connected,sync,close,buzz:i => send({type:'buzz',epoch,seat:i})};
})();
