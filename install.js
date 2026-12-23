'use strict';
let installOffer;
window.addEventListener('beforeinstallprompt', event => {
  event.preventDefault();
  installOffer = event;
});
window.addEventListener('appinstalled', () => {
  installOffer = null;
  toast('コートサイドをインストールしました');
});
async function installCourtside() {
  if (matchMedia('(display-mode: standalone)').matches || (matchMedia('(display-mode: fullscreen)').matches && !document.fullscreenElement)) {
    toast('アプリとして起動中です');
    return;
  }
  const offer = installOffer;
  installOffer = null;
  if (offer) {
    try {
      await offer.prompt();
      await offer.userChoice;
      return;
    } catch {}
  }
  dialog('スマホにインストール','<p>AndroidのChromeでこのゲームを直接開き、右上の「⋮」から「アプリをインストール」または「ホーム画面に追加」を選んでください。</p><p class="subline">別のブラウザに移るときは、先に監督メニューでセーブを書き出すと、続きから遊べます。</p>');
}
if ('serviceWorker' in navigator && window.isSecureContext) {
  navigator.serviceWorker.register('./sw.js').catch(()=>{});
}
