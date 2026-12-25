// 설치 안내. QR 주소(…/?install)로 들어온 사람에게만 화면 아래에 띄운다.
// 안드로이드 Chrome은 버튼으로 바로 설치하고, 아이폰은 브라우저가 막아 두어 방법만 알려 준다.
const installed = matchMedia('(display-mode: standalone)').matches || navigator.standalone;
if (new URLSearchParams(location.search).has('install') && !installed) {
  const iphone = /iPhone|iPad/.test(navigator.userAgent) || (/Macintosh/.test(navigator.userAgent) && navigator.maxTouchPoints > 1);
  const bar = document.createElement('aside');
  bar.className = 'install-bar';
  bar.setAttribute('aria-label', '앱 설치 안내');
  bar.innerHTML = `<p><strong>휴대폰에 설치하기</strong><span>${iphone ? 'Safari 공유 버튼 → 홈 화면에 추가' : 'Chrome 메뉴(⋮) → 홈 화면에 추가'}</span></p>
    <button type="button" class="btn-main" data-install hidden>설치</button>
    <button type="button" class="install-close" aria-label="닫기">✕</button>`;
  document.body.append(bar);
  const go = bar.querySelector('[data-install]');
  let ask;
  addEventListener('beforeinstallprompt', (e) => {
    e.preventDefault();
    ask = e;
    go.hidden = false;
    bar.querySelector('span').textContent = '설치를 누르면 홈 화면에 추가됩니다';
  });
  go.addEventListener('click', async () => {
    ask.prompt();
    const { outcome } = await ask.userChoice;
    if (outcome === 'accepted') bar.remove();
    go.hidden = true; // 한 번 물은 뒤에는 브라우저가 다시 묻지 못한다
    bar.querySelector('span').textContent = 'Chrome 메뉴(⋮) → 홈 화면에 추가';
  });
  addEventListener('appinstalled', () => bar.remove());
  bar.querySelector('.install-close').addEventListener('click', () => bar.remove());
}
