(function () {
  'use strict';

  var KEY = 'biomaterials-img-v2';
  var LETTERS = ['A', 'B', 'C', 'D'];

  var ALL = QUESTIONS.slice();

  var topics = [];
  ALL.forEach(function (q) {
    if (topics.indexOf(q.topic) === -1) topics.push(q.topic);
  });

  var state = { cur: 0, filter: 'all', answers: {}, orders: {} };

  var el = {
    tabQuiz: document.getElementById('tabQuiz'),
    tabMistakes: document.getElementById('tabMistakes'),
    mistakeBadge: document.getElementById('mistakeBadge'),
    counter: document.getElementById('counter'),
    answered: document.getElementById('answeredCount'),
    progress: document.getElementById('progressFill'),
    topicFilter: document.getElementById('topicFilter'),
    quizView: document.getElementById('quizView'),
    mistakesView: document.getElementById('mistakesView'),
    aboutView: document.getElementById('aboutView'),
    image: document.getElementById('qImage'),
    qText: document.getElementById('qText'),
    options: document.getElementById('options'),
    feedback: document.getElementById('feedback'),
    why: document.getElementById('whyText'),
    study: document.getElementById('studyBlock'),
    terms: document.getElementById('termsList'),
    explain: document.getElementById('explainText'),
    prev: document.getElementById('prevBtn'),
    next: document.getElementById('nextBtn'),
    mistakesList: document.getElementById('mistakesList'),
    mistakesSummary: document.getElementById('mistakesSummary'),
    clearBtn: document.getElementById('clearBtn'),
    introBtn: document.getElementById('introBtn'),
    aboutBack: document.getElementById('aboutBack')
  };

  function list() {
    if (state.filter === 'all') return ALL;
    return ALL.filter(function (q) { return q.topic === state.filter; });
  }

  function load() {
    var raw;
    try { raw = localStorage.getItem(KEY); } catch (e) { return; }
    if (!raw) return;
    try {
      var data = JSON.parse(raw);
      if (!data || data.v !== 2) return;
      state.cur = typeof data.cur === 'number' ? data.cur : 0;
      state.filter = data.filter || 'all';
      state.answers = data.answers || {};
      state.orders = data.orders || {};
    } catch (e) {}
  }

  function save() {
    try {
      localStorage.setItem(KEY, JSON.stringify({
        v: 2, cur: state.cur, filter: state.filter,
        answers: state.answers, orders: state.orders
      }));
    } catch (e) {}
  }

  function shuffle(n) {
    var a = [];
    for (var i = 0; i < n; i++) a.push(i);
    for (var j = a.length - 1; j > 0; j--) {
      var k = Math.floor(Math.random() * (j + 1));
      var t = a[j]; a[j] = a[k]; a[k] = t;
    }
    return a;
  }

  function orderFor(q) {
    var o = state.orders[q.id];
    if (!o || o.length !== q.options.length) {
      o = shuffle(q.options.length);
      state.orders[q.id] = o;
    }
    return o;
  }

  function answeredCount() {
    return list().filter(function (q) { return !!state.answers[q.id]; }).length;
  }

  function wrongList() {
    return list().map(function (q, i) { return { q: q, idx: i }; })
      .filter(function (it) {
        var a = state.answers[it.q.id];
        if (!a) return false;
        var order = state.orders[it.q.id] || [];
        return order[a.chosen] !== it.q.answer;
      });
  }

  function updateBadge() {
    var n = wrongList().length;
    el.mistakeBadge.textContent = n;
    el.mistakeBadge.hidden = n === 0;
  }

  function showView(name) {
    el.quizView.hidden = name !== 'quiz';
    el.mistakesView.hidden = name !== 'mistakes';
    el.aboutView.hidden = name !== 'about';
    el.tabQuiz.classList.toggle('is-active', name === 'quiz');
    el.tabMistakes.classList.toggle('is-active', name === 'mistakes');
    document.querySelector('.navbar').style.display = name === 'quiz' ? '' : 'none';
    window.scrollTo(0, 0);
  }

  function renderStudy(q, a) {
    if (!a) {
      el.study.hidden = true;
      el.terms.innerHTML = '';
      el.explain.textContent = '';
      return;
    }
    el.terms.innerHTML = '';
    (q.terms || []).forEach(function (pair) {
      var li = document.createElement('li');
      var en = document.createElement('span');
      en.className = 'term-en';
      en.dir = 'ltr';
      en.textContent = pair[0];
      var eq = document.createElement('span');
      eq.className = 'term-eq';
      eq.textContent = '=';
      var ar = document.createElement('span');
      ar.className = 'term-ar';
      ar.textContent = pair[1];
      li.appendChild(en);
      li.appendChild(eq);
      li.appendChild(ar);
      el.terms.appendChild(li);
    });
    el.explain.textContent = q.explain || '';
    el.study.hidden = !(q.terms && q.terms.length) && !q.explain;
  }

  function renderQuiz() {
    var items = list();
    if (!items.length) return;
    if (state.cur >= items.length) state.cur = items.length - 1;
    if (state.cur < 0) state.cur = 0;

    var q = items[state.cur];
    var a = state.answers[q.id];
    var order = orderFor(q);

    el.image.src = q.id + '.jpg';
    el.image.alt = 'صورة السؤال ' + (state.cur + 1);
    el.qText.textContent = q.q;
    el.counter.textContent = 'السؤال ' + (state.cur + 1) + ' من ' + items.length;
    el.answered.textContent = answeredCount() + ' مُجاب';
    el.progress.style.width = (((state.cur + 1) / items.length) * 100) + '%';

    el.options.innerHTML = '';
    order.forEach(function (origIdx, pos) {
      var b = document.createElement('button');
      b.type = 'button';
      b.className = 'opt';

      var letter = document.createElement('span');
      letter.className = 'letter';
      letter.textContent = LETTERS[pos] || String(pos + 1);

      var text = document.createElement('span');
      text.className = 'text';
      text.textContent = q.options[origIdx];

      b.appendChild(letter);
      b.appendChild(text);

      if (a) {
        b.disabled = true;
        if (origIdx === q.answer) b.classList.add('correct');
        if (pos === a.chosen && origIdx !== q.answer) b.classList.add('wrong');
      } else {
        b.addEventListener('click', function () { choose(pos); });
      }
      el.options.appendChild(b);
    });

    if (!a) {
      el.feedback.textContent = 'اختر الإجابة الصحيحة';
      el.feedback.className = 'feedback muted';
      el.why.hidden = true;
      el.why.textContent = '';
    } else {
      var chosenOrig = order[a.chosen];
      if (chosenOrig === q.answer) {
        el.feedback.textContent = 'إجابة صحيحة ✓';
        el.feedback.className = 'feedback ok';
      } else {
        el.feedback.textContent = 'إجابة خاطئة — الإجابة الصحيحة: \u200E' + q.options[q.answer] + '\u200E';
        el.feedback.className = 'feedback no';
      }
      el.why.textContent = q.why;
      el.why.hidden = false;
    }
    renderStudy(q, a);

    el.prev.disabled = state.cur === 0;
    el.next.disabled = state.cur === items.length - 1;
    el.next.textContent = state.cur === items.length - 1 ? 'آخر سؤال' : 'التالي';

    var nx = items[state.cur + 1];
    if (nx) { var im = new Image(); im.src = nx.id + '.jpg'; }

    updateBadge();
  }

  function renderMistakes() {
    var listArr = wrongList();
    el.mistakesList.innerHTML = '';
    el.mistakesSummary.textContent = listArr.length
      ? 'أخطأت في ' + listArr.length + ' من ' + list().length + ' سؤال'
      : 'لا توجد أخطاء حتى الآن';

    if (!listArr.length) {
      var p = document.createElement('p');
      p.className = 'empty muted';
      p.textContent = 'أكمل الأسئلة، وسيظهر هنا كل سؤال أخطأت فيه مع الصورة والإجابة الصحيحة.';
      el.mistakesList.appendChild(p);
      return;
    }

    listArr.forEach(function (item) {
      var card = document.createElement('div');
      card.className = 'm-card';

      var img = document.createElement('img');
      img.src = item.q.id + '.jpg';
      img.alt = 'صورة السؤال ' + (item.idx + 1);
      img.loading = 'lazy';

      var body = document.createElement('div');
      body.className = 'm-body';

      var t = document.createElement('div');
      t.className = 'm-title';
      t.textContent = 'السؤال ' + (item.idx + 1);

      var qt = document.createElement('div');
      qt.className = 'm-q';
      qt.textContent = item.q.q;

      var c = document.createElement('div');
      c.className = 'm-chosen';
      var order = state.orders[item.q.id] || [];
      var chosenOrig = order[state.answers[item.q.id].chosen];
      c.textContent = 'اخترت: ' + item.q.options[chosenOrig];

      var r = document.createElement('div');
      r.className = 'm-right';
      r.textContent = 'الصحيح: ' + item.q.options[item.q.answer];

      var w = document.createElement('div');
      w.className = 'm-why';
      w.textContent = item.q.why;

      var ex = document.createElement('div');
      ex.className = 'm-explain';
      ex.textContent = item.q.explain || '';

      var btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'm-jump';
      btn.textContent = 'اذهب إلى السؤال';
      btn.addEventListener('click', function () {
        showView('quiz');
        goTo(item.idx);
      });

      body.appendChild(t);
      body.appendChild(qt);
      body.appendChild(c);
      body.appendChild(r);
      body.appendChild(w);
      if (item.q.explain) body.appendChild(ex);
      body.appendChild(btn);
      card.appendChild(img);
      card.appendChild(body);
      el.mistakesList.appendChild(card);
    });
  }

  function choose(pos) {
    var q = list()[state.cur];
    if (state.answers[q.id]) return;
    state.answers[q.id] = { chosen: pos };
    save();
    renderQuiz();
  }

  function goTo(i) {
    var items = list();
    if (i < 0) i = 0;
    if (i > items.length - 1) i = items.length - 1;
    state.cur = i;
    save();
    renderQuiz();
    window.scrollTo(0, 0);
  }

  function buildFilter() {
    var opts = ['<option value="all">كل الأسئلة (' + ALL.length + ')</option>'];
    topics.forEach(function (t) {
      var n = ALL.filter(function (q) { return q.topic === t; }).length;
      opts.push('<option value="' + t.replace(/"/g, '&quot;') + '">' + t + ' (' + n + ')</option>');
    });
    el.topicFilter.innerHTML = opts.join('');
    el.topicFilter.value = state.filter;
  }

  function firstUnanswered() {
    var items = list();
    for (var i = 0; i < items.length; i++) {
      if (!state.answers[items[i].id]) return i;
    }
    return 0;
  }

  el.topicFilter.addEventListener('change', function () {
    state.filter = el.topicFilter.value;
    state.cur = firstUnanswered();
    save();
    renderQuiz();
    showView('quiz');
  });

  el.tabQuiz.addEventListener('click', function () { showView('quiz'); renderQuiz(); });
  el.tabMistakes.addEventListener('click', function () { showView('mistakes'); renderMistakes(); });
  el.introBtn.addEventListener('click', function () { showView('about'); });
  el.aboutBack.addEventListener('click', function () { showView('quiz'); renderQuiz(); });

  el.prev.addEventListener('click', function () { goTo(state.cur - 1); });
  el.next.addEventListener('click', function () { goTo(state.cur + 1); });

  el.clearBtn.addEventListener('click', function () {
    if (!window.confirm('هل تريد مسح كل التقدم والأخطاء؟')) return;
    state.answers = {};
    state.orders = {};
    state.cur = 0;
    save();
    renderQuiz();
    updateBadge();
  });

  load();
  buildFilter();
  showView('quiz');
  renderQuiz();
})();
