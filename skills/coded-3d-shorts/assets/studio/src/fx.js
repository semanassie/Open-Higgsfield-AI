/* global ShortsCore */
(function (global) {
  function clearOverlay() {
    const { overlay, overlayCtx, W, H } = ShortsCore.state;
    if (!overlayCtx) return;
    overlayCtx.clearRect(0, 0, W || 1080, H || 1920);
  }

  function drawCaption(words, t, shotStart) {
    const ctx = ShortsCore.state.overlayCtx;
    if (!ctx || !words?.length) return;
    const visible = words.filter((w) => t >= w.start);
    if (!visible.length) return;
    const line = visible.slice(-3).map((w) => w.text).join(' ');
    ctx.save();
    ctx.font = 'bold 54px system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.lineWidth = 10;
    ctx.strokeStyle = 'rgba(0,0,0,0.75)';
    ctx.fillStyle = '#ffffff';
    const y = 1320;
    ctx.strokeText(line.toLowerCase(), 540, y);
    ctx.fillText(line.toLowerCase(), 540, y);
    ctx.restore();
    void shotStart;
  }

  function drawNameTag(label, t, appearAt) {
    const ctx = ShortsCore.state.overlayCtx;
    if (!ctx || t < appearAt) return;
    const typed = Math.min(label.length, Math.floor((t - appearAt) * 14));
    const text = label.slice(0, typed);
    ctx.save();
    ctx.font = 'bold 42px system-ui, sans-serif';
    ctx.fillStyle = '#ff5c8a';
    ctx.strokeStyle = 'rgba(0,0,0,0.7)';
    ctx.lineWidth = 6;
    ctx.textAlign = 'left';
    ctx.strokeText(text, 120, 480);
    ctx.fillText(text, 120, 480);
    ctx.restore();
  }

  function drawTicks(t, appearAt) {
    const ctx = ShortsCore.state.overlayCtx;
    if (!ctx || t < appearAt) return;
    ctx.save();
    ctx.font = 'bold 64px system-ui, sans-serif';
    ctx.fillStyle = '#3dce7a';
    ctx.fillText('✓ ✓ ✓', 400, 360);
    ctx.restore();
  }

  function drawThought(t, appearAt) {
    const ctx = ShortsCore.state.overlayCtx;
    if (!ctx || t < appearAt || t > appearAt + 2.2) return;
    ctx.save();
    ctx.beginPath();
    ctx.fillStyle = 'rgba(255,255,255,0.92)';
    ctx.strokeStyle = '#222';
    ctx.lineWidth = 4;
    ctx.arc(820, 520, 70, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.font = '48px system-ui';
    ctx.textAlign = 'center';
    ctx.fillStyle = '#222';
    ctx.fillText('🌡', 820, 535);
    ctx.restore();
  }

  function drawPuffs(scene, t, events) {
    // Lightweight: scale a shared puff marker via userData; actual particles optional
    void scene;
    void t;
    void events;
  }

  global.ShortsFx = {
    clearOverlay,
    drawCaption,
    drawNameTag,
    drawTicks,
    drawThought,
    drawPuffs,
  };
})(window);
