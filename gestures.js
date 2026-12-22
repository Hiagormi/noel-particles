(() => {
  // 用三维关节间距和掌宽作比较，手掌远近与画面宽高比不影响阈值。
  function classify(points) {
    const dist = (i, j) => {
      const a = points[i], b = points[j];
      return Math.hypot(a.x - b.x, a.y - b.y, a.z - b.z);
    };
    const width = dist(5, 17);
    const extended = [8, 12, 16, 20].filter(i => dist(i, 0) > 1.18 * dist(i - 2, 0));
    if (!extended.length && dist(8, 0) < 1.3 * width) return 'fist';
    if (dist(4, 8) < 0.34 * width) return 'pinch';
    if (extended.length >= 3) return 'open';
    if (extended.length===2 && extended[0]===8 && extended[1]===12 && dist(8,12)>.37*width) return 'next';
    if (extended.length===1 && extended[0]===8) return 'point';
    return null;
  }

  // 从页面已带的资源加载，直开本地文件也不需要跨域请求。
  function bytes(data) {
    if (Uint8Array.fromBase64) return Uint8Array.fromBase64(data);
    const raw = atob(data);
    const out = new Uint8Array(raw.length);
    for (let i=0; i<out.length; i++) out[i] = raw.charCodeAt(i);
    return out;
  }

  async function makeDetector() {
    const { FilesetResolver, HandLandmarker } = await import(noelHands.module);
    const name = await FilesetResolver.isSimdSupported() ? 'vision_wasm_internal' : 'vision_wasm_nosimd_internal';
    const wasm = new Blob([bytes(noelHands[name+'.wasm'])], {type:'application/wasm'});
    const js = new Blob([bytes(noelHands[name+'.js'])], {type:'text/javascript'});
    const files = {wasmLoaderPath:URL.createObjectURL(js), wasmBinaryPath:URL.createObjectURL(wasm)};
    try {
      return await HandLandmarker.createFromOptions(files, {
        baseOptions:{ modelAssetBuffer:bytes(noelHands.model) },
        runningMode:'VIDEO', numHands:1, minHandDetectionConfidence:0.55
      });
    } finally {
      URL.revokeObjectURL(files.wasmLoaderPath);
      URL.revokeObjectURL(files.wasmBinaryPath);
    }
  }

  const isInfrared = name => /\bIR\b|infrared|红外|Windows Hello/i.test(name);
  async function visibleCamera(exclude) {
    const devices = await navigator.mediaDevices.enumerateDevices();
    return devices.find(d=>d.kind==='videoinput' && d.deviceId && d.deviceId!==exclude && d.label && !isInfrared(d.label));
  }
  window.createHandControl = ({ video, onMove, onAction, onStatus, onError }) => {
    let active;

    function stop() {
      if (!active) return;
      const s = active;
      active = null;
      cancelAnimationFrame(s.frame);
      window.removeEventListener('pagehide', stop);
      s.video.srcObject?.getTracks().forEach(t => t.stop());
      s.video.srcObject = null;
      s.video.hidden = true;
      s.detector?.close();
    }

    async function init(s) {
      const { video } = s;
      const fail = (message) => {
        if (active !== s) return;
        stop();
        onError?.(new Error(message));
      };
      let loadingModel = false;
      try {
        let camera = await visibleCamera();
        for (let attempt=0; attempt<2; attempt++) {
          if (active !== s) return;
          let track;
          try {
            const source = camera ? {deviceId:{exact:camera.deviceId}} : {facingMode:'user'};
            const stream = await navigator.mediaDevices.getUserMedia({
              audio:false, video:{ ...source, width:{ideal:640}, height:{ideal:480} }
            });
            [track] = stream.getVideoTracks();
            if (active !== s) return track.stop();
            if (isInfrared(track.label)) throw new Error('IR');
            video.srcObject = stream;
            video.muted = video.playsInline = true;
            video.hidden = false;
            let timer;
            const interrupted = new Promise((_, reject)=>{
              track.onended = ()=>reject(new Error('stream ended'));
              timer = setTimeout(()=>reject(new Error('video timeout')),6000);
            });
            try { await Promise.race([video.play(),interrupted]); }
            finally { clearTimeout(timer); }
            if (active !== s) return;
            track.onended = ()=>fail('摄像头已断开，请检查连接后再点手势');
            break;
          } catch (error) {
            track?.stop();
            if (active !== s) return;
            video.srcObject = null;
            if (attempt || error.name==='NotAllowedError') throw error;
            camera = await visibleCamera(track?.getSettings().deviceId || camera?.deviceId);
            if (!camera) throw error;
          }
        }
        if (active !== s) return;
        loadingModel = true;
        onStatus('loading');
        const detector = await makeDetector();
        if (active !== s) return detector.close();
        s.detector = detector;
      } catch (err) {
        if (active !== s) return;
        stop();
        if (loadingModel) {
          console.error('手势模型加载失败',err);
          throw new Error('手势模型未能启动，请用 Edge 或 Chrome 开启硬件加速后再试');
        }
        if (err.name === 'NotAllowedError') throw new Error('摄像头权限被拒绝，请点地址栏左侧站点权限，允许摄像头后重试');
        if (err.name === 'NotFoundError') throw new Error('未找到摄像头，请检查设备连接');
        if (err.message==='IR') throw new Error('选中了红外摄像头，请在浏览器中切换到普通摄像头');
        throw new Error('摄像头没有返回画面，请打开镜头挡板、关闭占用相机的应用后重试');
      }

      let lastTime = performance.now(), lastFrame = -1, seen = -Infinity;
      let x, y, candidate, count, fired = null;
      onStatus('searching');
      function frame(now) {
        if (active !== s) return;
        s.frame = requestAnimationFrame(frame);
        if (now - lastTime < 54) return;
        if (video.readyState < 2 || video.currentTime === lastFrame) {
          if (now-lastTime > 5000) fail('摄像头画面已停止，请检查相机后重新开启手势');
          return;
        }
        lastTime = now;
        lastFrame = video.currentTime;
        let result;
        try { result = s.detector.detectForVideo(video, now); }
        catch { fail('手势识别中断，请重新点手势'); return; }
        const hand = result.landmarks[0];
        if (!hand) {
          count = 0;
          if (x !== undefined && now - seen > 300) {
            x = y = undefined;
            fired = null;
            onStatus('searching');
          }
          return;
        }
        seen = now;
        if (x === undefined) onStatus('tracking');
        const gesture = classify(result.worldLandmarks[0]);
        const location = k => Math.max(0, Math.min(1, gesture==='point'||gesture==='pinch' ? hand[8][k] :
          (hand[0][k]+hand[5][k]+hand[17][k])/3));
        const px = 1 - location('x'), py = location('y');
        x = x === undefined ? px : x + (px - x) * 0.48;
        y = y === undefined ? py : y + (py - y) * 0.48;
        onMove(x, y, gesture);
        count = candidate === gesture ? count + 1 : 1;
        candidate = gesture;
        if (count >= (gesture==='next'||!gesture ? 5 : 3) && gesture !== fired) {
          fired = gesture;
          if (gesture) onAction(gesture);
        }
      }
      s.frame = requestAnimationFrame(frame);
    }

    async function start() {
      if (active) return active.ready;
      if (!navigator.mediaDevices?.getUserMedia) throw new Error('当前页面无法访问摄像头，请用启动.bat 在系统浏览器打开');
      window.addEventListener('pagehide', stop);
      active = { video };
      active.ready = init(active);
      return active.ready;
    }
    return { start, stop };
  };
})();
