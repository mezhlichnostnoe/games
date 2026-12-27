 
 
window.Ads = window.Ads || (() => {
return {
stub: true,
ready: () => true,
reward() {
const en = document.documentElement.lang === 'en', box = document.createElement('div');
box.id = 'adStub';
box.innerHTML = `<p>${en ? 'An ad will play here' : 'Здесь будет реклама'}</p><b>3</b><button>${en ? 'Close without reward' : 'Закрыть без награды'}</button>`;
document.body.append(box);
return new Promise(done => {
let left = 3;
const end = ok => { clearInterval(timer); box.remove(); done(ok); };
const timer = setInterval(() => { if (--left <= 0) end(true); else box.querySelector('b').textContent = left; }, 1000);
box.querySelector('button').onclick = () => end(false);
});
},
};
})();
