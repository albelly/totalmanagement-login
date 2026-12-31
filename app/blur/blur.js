// カメラの映像の、人のうしろだけをぼかす。使うときにだけ読み込まれる。
'use strict';

(() => {
  const here = new URL('.', document.currentScript.src).href;
  let engine;

  const load = () => engine ??= (async () => {
    await new Promise((done, fail) => {
      const s = document.createElement('script');
      s.src = here + 'selfie_segmentation.js';
      s.onload = done;
      s.onerror = () => fail(new Error('背景ぼかしを読み込めませんでした'));
      document.head.append(s);
    });
    const made = new self.SelfieSegmentation({ locateFile: (f) => here + f });
    made.setOptions({ modelSelection: 1 });
    await made.initialize();
    return made;
  })().catch((e) => {
    engine = undefined;
    throw e;
  });

  /** [mode] は light / strong / plain(無地)。もとの映像を受け取り、作り替えた映像を返す。 */
  self.hirobaBlur = async (source, mode) => {
    const seg = await load();
    const raw = source.getVideoTracks()[0];
    const video = document.createElement('video');
    video.muted = true;
    video.playsInline = true;
    video.srcObject = new MediaStream([raw]);
    await video.play();
    const out = document.createElement('canvas');
    out.width = video.videoWidth;
    out.height = video.videoHeight;
    const pen = out.getContext('2d');
    seg.onResults((r) => {
      const { width: w, height: h } = out;
      pen.save();
      pen.clearRect(0, 0, w, h);
      pen.filter = 'blur(3px)'; // 人のふちをなめらかに
      pen.drawImage(r.segmentationMask, 0, 0, w, h);
      pen.globalCompositeOperation = 'source-in';
      pen.filter = 'none';
      pen.drawImage(r.image, 0, 0, w, h);
      pen.globalCompositeOperation = 'destination-over';
      if (mode === 'plain') {
        const g = pen.createLinearGradient(0, 0, w, h);
        g.addColorStop(0, '#dcebfb');
        g.addColorStop(1, '#bfe3d0');
        pen.fillStyle = g;
        pen.fillRect(0, 0, w, h);
      } else {
        const px = Math.round((mode === 'strong' ? 0.05 : 0.02) * w);
        pen.filter = `blur(${px}px)`;
        // ふちが透けないように、少し広げて敷く
        pen.drawImage(r.image, -px, -px, w + px * 2, h + px * 2);
      }
      pen.restore();
    });
    await seg.send({ image: video });
    const made = out.captureStream(24);
    const track = made.getVideoTracks()[0];
    const next = async () => {
      if (track.readyState === 'ended' || raw.readyState === 'ended') {
        raw.stop();
        track.stop();
        video.srcObject = null;
        return;
      }
      const start = performance.now();
      try {
        if (video.videoWidth && out.width !== video.videoWidth) {
          out.width = video.videoWidth;
          out.height = video.videoHeight;
        }
        await seg.send({ image: video });
      } catch (_) {}
      setTimeout(next, Math.max(0, 40 - (performance.now() - start)));
    };
    next();
    return made;
  };
})();
