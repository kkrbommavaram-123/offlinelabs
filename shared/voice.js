// Reads a line aloud, for children who are still learning to read. Uses only voices stored on the device,
// so nothing is sent anywhere and it works offline. Where the phone has no voice for the language, canSay() is false.
(function (root) {
  const synth = root.speechSynthesis;
  const voiceFor = lang => (synth ? synth.getVoices().find(v => v.localService && v.lang.toLowerCase().split(/[-_]/)[0] === lang) : null);
  // `done` runs when the text has been read, or cannot be read
  function say(text, lang, done) {
    const voice = voiceFor(lang);
    if (!voice) return;
    synth.cancel();
    const u = new SpeechSynthesisUtterance(text.replace(/[\u00AD\u200E\u200F\u202A-\u202C\u2066\u2069]/g, '').replace(/\u00a0/g, ' '));
    u.voice = voice; u.lang = voice.lang; u.rate = 0.9;
    if (done) u.onend = u.onerror = done;
    synth.speak(u);
  }
  // `f` runs when the list of voices arrives, which on some phones is a moment after the page opens
  const onVoices = f => { if (synth && synth.addEventListener) synth.addEventListener('voiceschanged', f); };
  root.OfflineVoice = { canSay: lang => !!voiceFor(lang), say, stop: () => { if (synth) synth.cancel(); }, onVoices };
})(window);
