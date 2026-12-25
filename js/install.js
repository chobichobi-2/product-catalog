// 홈 화면 추가 안내. …/?install 로 들어온 사람에게만 큰 글씨로 화면 전체에 띄운다.
// 안드로이드 Chrome은 버튼 하나로 설치된다. 아이폰은 자동 설치가 막혀 있어 누르는 순서를 보여 준다.
const installed = matchMedia('(display-mode: standalone)').matches || navigator.standalone;
if (new URLSearchParams(location.search).has('install') && !installed) guide();

function guide() {
  const ua = navigator.userAgent;
  const iphone = /iPhone|iPad/.test(ua) || (/Macintosh/.test(ua) && navigator.maxTouchPoints > 1);
  const kakao = /KAKAOTALK/i.test(ua);
  const icon = (d) => `<svg viewBox="0 0 24 24" aria-hidden="true">${d}</svg>`;
  const share = icon('<path d="M8 9H5v12h14V9h-3M12 15V2M8 6l4-4 4 4"/>');
  const more = icon('<g fill="currentColor"><circle cx="5" cy="12" r="1.4"/><circle cx="12" cy="12" r="1.4"/><circle cx="19" cy="12" r="1.4"/></g>');
  const dots = icon('<g fill="currentColor"><circle cx="12" cy="5" r="1.4"/><circle cx="12" cy="12" r="1.4"/><circle cx="12" cy="19" r="1.4"/></g>');
  const plus = icon('<rect x="3" y="3" width="18" height="18" rx="4"/><path d="M12 8v8M8 12h8"/>');
  const step = (pic, text, sub = '') => `<li>${pic}<p>${text}${sub ? `<small>${sub}</small>` : ''}</p></li>`;
  const steps = iphone
    ? step(share, '<b>공유</b> 버튼을 누르세요', `안 보이면 ${more} 를 먼저 누르세요`) +
      step(plus, '<b>홈 화면에 추가</b>를 누르세요', '안 보이면 화면을 위로 올리세요') +
      step('<span class="guide-add">추가</span>', '오른쪽 위 <b>추가</b>를 누르세요')
    : step(dots, '오른쪽 위 <b>점 세 개</b>를 누르세요', '삼성 인터넷은 오른쪽 아래 줄 세 개') +
      step(plus, '<b>홈 화면에 추가</b>를 누르세요', '"앱 설치"라고 나올 수도 있어요') +
      step('<span class="guide-add">추가</span>', '<b>추가</b> 또는 <b>설치</b>를 누르세요');

  const box = document.createElement('dialog');
  box.className = 'guide';
  box.setAttribute('aria-labelledby', 'guide-title');
  box.innerHTML = `<h2 id="guide-title" tabindex="-1" autofocus>홈 화면에 추가하기</h2>
    <div class="guide-body">${kakao
      ? `<p class="guide-lead">카카오톡 안에서는 추가할 수 없어요.<br>아래 버튼을 눌러 주세요.</p>
         <a class="guide-main" href="kakaotalk://web/openExternal?url=${encodeURIComponent(location.href)}">${iphone ? 'Safari로 열기' : '인터넷으로 열기'}</a>`
      : `<ol>${steps}</ol>`}</div>
    <button type="button" class="guide-close">${kakao ? '그냥 볼게요' : '안내 닫기'}</button>`;
  document.body.append(box);
  box.showModal();
  const close = () => { box.close(); box.remove(); bar?.remove(); };
  let bar;

  // 공유 버튼은 브라우저 것이라 안내 창이 떠 있어도 누를 수 있다. 닫아도 다시 볼 수 있게 작은 버튼을 남긴다.
  box.querySelector('.guide-close').addEventListener('click', () => {
    box.close();
    if (bar || kakao) return;
    bar = document.createElement('button');
    bar.type = 'button';
    bar.className = 'guide-again';
    bar.textContent = '홈 화면에 추가하기';
    bar.addEventListener('click', () => box.showModal());
    document.body.append(bar);
  });

  addEventListener('beforeinstallprompt', (e) => {
    e.preventDefault();
    const body = box.querySelector('.guide-body');
    body.innerHTML = '<p class="guide-lead">버튼을 누르고<br>한 번 더 <b>설치</b>를 누르면 끝이에요.</p><button type="button" class="guide-main">설치하기</button>';
    body.querySelector('button').addEventListener('click', async () => {
      e.prompt();
      const { outcome } = await e.userChoice;
      if (outcome === 'accepted') close();
      else body.innerHTML = `<ol>${steps}</ol>`; // 한 번 취소하면 브라우저가 다시 묻지 못한다
    });
  });
  addEventListener('appinstalled', close);
}
