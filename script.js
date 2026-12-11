/**
 * JARVES AI - Main Application Controller
 * Coordinates UI, Navigation, Activation/Deactivation Codes, Memory, Reminders, Study & Security Modals
 */

document.addEventListener('DOMContentLoaded', () => {
  const APP_STORAGE_KEY = 'jarves_app_state_v1';

  // Default App State
  let appState = {
    isAwake: false,
    uiLang: 'bn',
    settings: {
      userName: 'Student / User',
      wakeCode: 'jarves wake up',
      sleepCode: 'jarves sleep',
      voiceLang: 'bn-BD',
      ttsVoice: 'auto',
      theme: 'dark',
      modules: {
        study: true,
        phone: true,
        memory: true,
        tts: true
      }
    },
    memories: [
      { id: 'm1', key: 'Assistant Name', value: 'JARVES AI' }
    ],
    customCommands: [
      {
        id: 'c1',
        trigger: 'পড়ার সময় হয়েছে',
        actionType: 'open_study',
        response: 'চলুন আজকের স্টাডি রুটিন অনুযায়ী পড়া শুরু করি!'
      }
    ],
    reminders: [],
    taskHistory: [],
    chatHistory: []
  };

  // Load saved state
  function loadAppState() {
    try {
      const saved = localStorage.getItem(APP_STORAGE_KEY);
      if (saved) {
        const parsed = JSON.parse(saved);
        appState = {
          ...appState,
          ...parsed,
          settings: {
            ...appState.settings,
            ...(parsed.settings || {}),
            modules: { ...appState.settings.modules, ...(parsed.settings?.modules || {}) }
          }
        };
      }
    } catch (e) {
      console.error('State load error:', e);
    }
  }

  function saveAppState() {
    localStorage.setItem(APP_STORAGE_KEY, JSON.stringify(appState));
  }

  loadAppState();
  const studyState = JarvesStudy.load();

  // DOM References
  const orbWrapper = document.getElementById('orbWrapper');
  const waveform = document.getElementById('waveform');
  const voiceStatusText = document.getElementById('voiceStatusText');
  const micBtn = document.getElementById('micBtn');
  const chatMessages = document.getElementById('chatMessages');
  const chatForm = document.getElementById('chatForm');
  const chatInput = document.getElementById('chatInput');

  // Toast Helper
  function showToast(msg) {
    const container = document.getElementById('toastContainer');
    const el = document.createElement('div');
    el.className = 'toast';
    el.textContent = msg;
    container.appendChild(el);
    setTimeout(() => el.remove(), 3500);
  }

  // Confirmation Modal Helper (Security Requirement)
  function askConfirmation(title, message) {
    return new Promise((resolve) => {
      const modal = document.getElementById('confirmModal');
      document.getElementById('confirmModalTitle').textContent = title;
      document.getElementById('confirmModalMessage').textContent = message;
      modal.classList.remove('hidden');

      const cleanup = (result) => {
        modal.classList.add('hidden');
        document.getElementById('confirmProceedBtn').onclick = null;
        document.getElementById('confirmCancelBtn').onclick = null;
        resolve(result);
      };

      document.getElementById('confirmProceedBtn').onclick = () => cleanup(true);
      document.getElementById('confirmCancelBtn').onclick = () => cleanup(false);
    });
  }

  // Log Phone / System Task History
  function logTaskHistory(actionText) {
    appState.taskHistory.unshift({
      time: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
      action: actionText
    });
    appState.taskHistory = appState.taskHistory.slice(0, 30);
    saveAppState();
    renderTaskHistory();
  }

  // Apply Theme & Module Visibility
  function applySettingsToUI() {
    document.documentElement.setAttribute('data-theme', appState.settings.theme);
    document.getElementById('displayUserName').textContent = appState.settings.userName;
    document.getElementById('userAvatar').textContent = (appState.settings.userName || 'U')[0].toUpperCase();

    document.getElementById('hintWakeCode').textContent = `"${appState.settings.wakeCode}"`;
    document.getElementById('hintSleepCode').textContent = `"${appState.settings.sleepCode}"`;

    // Settings inputs
    document.getElementById('settingUserName').value = appState.settings.userName;
    document.getElementById('settingWakeCode').value = appState.settings.wakeCode;
    document.getElementById('settingSleepCode').value = appState.settings.sleepCode;
    document.getElementById('settingVoiceLang').value = appState.settings.voiceLang;
    document.getElementById('settingTheme').value = appState.settings.theme;

    document.getElementById('modStudyToggle').checked = appState.settings.modules.study;
    document.getElementById('modPhoneToggle').checked = appState.settings.modules.phone;
    document.getElementById('modMemoryToggle').checked = appState.settings.modules.memory;
    document.getElementById('modTtsToggle').checked = appState.settings.modules.tts;

    // Show/Hide Nav items based on module switches
    document.getElementById('navStudy').classList.toggle('hidden', !appState.settings.modules.study);
    document.getElementById('navPhone').classList.toggle('hidden', !appState.settings.modules.phone);
    document.getElementById('navMemory').classList.toggle('hidden', !appState.settings.modules.memory);

    updateActivationBadge();
  }

  function updateActivationBadge() {
    const badge = document.getElementById('activationStateBadge');
    const text = document.getElementById('activationStateText');
    const dot = badge.querySelector('.dot');
    const wakeBtnLabel = document.getElementById('wakeBtnLabel');

    if (appState.isAwake) {
      text.textContent = 'ACTIVE • LISTENING';
      dot.className = 'dot dot-active';
      wakeBtnLabel.textContent = 'Deactivate';
    } else {
      text.textContent = 'STANDBY';
      dot.className = 'dot dot-standby';
      wakeBtnLabel.textContent = 'Activate';
    }
  }

  // Navigation Switching
  function switchView(viewName) {
    document.querySelectorAll('.view').forEach(v => v.classList.remove('active'));
    document.querySelectorAll('.nav-item').forEach(b => b.classList.remove('active'));

    const targetView = document.getElementById(`view-${viewName}`);
    const targetNav = document.querySelector(`.nav-item[data-view="${viewName}"]`);
    if (targetView) targetView.classList.add('active');
    if (targetNav) targetNav.classList.add('active');
  }

  document.querySelectorAll('.nav-item').forEach(btn => {
    btn.addEventListener('click', () => switchView(btn.dataset.view));
  });

  document.getElementById('editProfileBtn').addEventListener('click', () => switchView('settings'));

  // Chat Message Rendering
  function appendMessage(sender, text, source = '') {
    const div = document.createElement('div');
    div.className = `msg ${sender === 'user' ? 'msg-user' : 'msg-ai'}`;
    div.textContent = text;

    if (source) {
      const meta = document.createElement('span');
      meta.className = 'msg-meta';
      meta.textContent = `${source} • ${new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}`;
      div.appendChild(meta);
    }

    chatMessages.appendChild(div);
    chatMessages.scrollTop = chatMessages.scrollHeight;

    appState.chatHistory.push({ sender, text, source });
    appState.chatHistory = appState.chatHistory.slice(-40);
    saveAppState();
  }

  // Core Command & Natural Language Processor
  async function handleUserCommand(rawInput, viaVoice = false) {
    const input = rawInput.trim();
    if (!input) return;
    const lower = input.toLowerCase();

    appendMessage('user', input, viaVoice ? 'Voice' : 'Text');

    const wakeCode = appState.settings.wakeCode.toLowerCase();
    const sleepCode = appState.settings.sleepCode.toLowerCase();

    // 1. Check Activation Code
    if (lower.includes(wakeCode)) {
      appState.isAwake = true;
      saveAppState();
      updateActivationBadge();
      const reply = `JARVES AI সক্রিয় হয়েছে, ${appState.settings.userName}। আমি শুনছি, বলুন কী করতে হবে?`;
      appendMessage('ai', reply, 'System Core');
      JarvesVoice.speak(reply);
      return;
    }

    // 2. Check Deactivation Code
    if (lower.includes(sleepCode)) {
      appState.isAwake = false;
      saveAppState();
      updateActivationBadge();
      const reply = 'JARVES AI এখন Standby মোডে যাচ্ছে। আবার চালু করতে আপনার Activation Code বলুন।';
      appendMessage('ai', reply, 'System Core');
      JarvesVoice.speak(reply);
      return;
    }

    // If Wake Listener is active but assistant is in Standby mode
    if (viaVoice && document.getElementById('continuousListenToggle').checked && !appState.isAwake) {
      voiceStatusText.textContent = `Standby: চালু করতে "${appState.settings.wakeCode}" বলুন`;
      return;
    }

    // Auto-activate when user directly interacts via button or text
    if (!appState.isAwake) {
      appState.isAwake = true;
      saveAppState();
      updateActivationBadge();
    }

    // 3. Check Custom Voice Commands
    const matchedCmd = appState.customCommands.find(c => lower.includes(c.trigger.toLowerCase()));
    if (matchedCmd) {
      appendMessage('ai', matchedCmd.response, 'Custom Command');
      JarvesVoice.speak(matchedCmd.response);
      logTaskHistory(`Custom Command: ${matchedCmd.trigger}`);
      if (matchedCmd.actionType === 'open_study') switchView('study');
      if (matchedCmd.actionType === 'open_phone') switchView('phone');
      return;
    }

    // 4. Built-in Quick Action Intents (Navigation / Reminder / Memory)
    if (lower.includes('রিমাইন্ডার') || lower.includes('remind')) {
      const minsMatch = lower.match(/(\d+)\s*(মিনিট|minute|min)/);
      const mins = minsMatch ? parseInt(minsMatch[1], 10) : 5;
      const targetTime = new Date(Date.now() + mins * 60000);
      addReminder(input, targetTime.toISOString());
      const reply = `ঠিক আছে, এখন থেকে ${mins} মিনিট পর (${targetTime.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}) রিমাইন্ডার সেট করা হয়েছে।`;
      appendMessage('ai', reply, 'Reminder Engine');
      JarvesVoice.speak(reply);
      return;
    }

    if (lower.startsWith('মনে রাখো') || lower.startsWith('remember')) {
      const note = input.replace(/^(মনে রাখো|remember)[:\s]*/i, '').trim();
      if (note) {
        appState.memories.unshift({ id: 'm_' + Date.now(), key: 'Quick Note', value: note });
        saveAppState();
        renderMemories();
        const reply = `তথ্যটি আপনার পার্সোনাল মেমোরিতে সংরক্ষণ করেছি: "${note}"`;
        appendMessage('ai', reply, 'Memory Core');
        JarvesVoice.speak(reply);
        return;
      }
    }

    // 5. Route to JARVES AI Engine (Secure Netlify Backend with Hybrid Fallback)
    voiceStatusText.textContent = 'JARVES চিন্তা করছে...';
    const aiResult = await JarvesAI.ask({
      message: input,
      mode: 'chat',
      context: {
        userName: appState.settings.userName,
        memories: appState.memories,
        dailyTasks: JarvesStudy.getState().dailyTasks,
        studyProfile: JarvesStudy.getState().profile
      }
    });

    voiceStatusText.textContent = 'প্রস্তুত';
    appendMessage('ai', aiResult.text, aiResult.source);
    JarvesVoice.speak(aiResult.text);
  }

  // Initialize Voice Engine
  JarvesVoice.init({
    lang: appState.settings.voiceLang,
    voiceURI: appState.settings.ttsVoice,
    ttsEnabled: appState.settings.modules.tts,
    callbacks: {
      onTranscript: (text) => handleUserCommand(text, true),
      onStateChange: (state) => {
        orbWrapper.classList.remove('listening', 'speaking');
        waveform.classList.remove('active');
        micBtn.classList.remove('recording');

        if (state === 'listening') {
          orbWrapper.classList.add('listening');
          waveform.classList.add('active');
          micBtn.classList.add('recording');
          voiceStatusText.textContent = 'শুনছি... কথা বলুন';
        } else if (state === 'speaking') {
          orbWrapper.classList.add('speaking');
          waveform.classList.add('active');
          voiceStatusText.textContent = 'JARVES উত্তর দিচ্ছে...';
        } else {
          voiceStatusText.textContent = 'মাইক্রোফোন চাপুন অথবা কমান্ড লিখুন';
        }
      },
      onError: (err) => {
        voiceStatusText.textContent = err;
      }
    }
  });

  // Populate TTS Voices when loaded
  function populateVoiceList() {
    const select = document.getElementById('settingTtsVoice');
    const voices = JarvesVoice.getAvailableVoices();
    select.innerHTML = '<option value="auto">Auto (বাংলা ও English স্মার্ট ডিটেকশন)</option>';
    voices.forEach(v => {
      const opt = document.createElement('option');
      opt.value = v.voiceURI;
      opt.textContent = `${v.name} (${v.lang})`;
      select.appendChild(opt);
    });
    select.value = appState.settings.ttsVoice;
  }
  if ('speechSynthesis' in window) {
    window.speechSynthesis.onvoiceschanged = populateVoiceList;
    populateVoiceList();
  }

  // Dashboard Event Listeners
  micBtn.addEventListener('click', () => JarvesVoice.startListening());
  document.getElementById('stopSpeakBtn').addEventListener('click', () => JarvesVoice.stopSpeaking());
  document.getElementById('continuousListenToggle').addEventListener('change', (e) => {
    JarvesVoice.setContinuous(e.target.checked);
    showToast(e.target.checked ? 'Wake Listener চালু হয়েছে' : 'Wake Listener বন্ধ হয়েছে');
  });

  document.getElementById('quickWakeToggle').addEventListener('click', () => {
    appState.isAwake = !appState.isAwake;
    saveAppState();
    updateActivationBadge();
    showToast(appState.isAwake ? 'JARVES AI Activated' : 'JARVES AI Standby');
  });

  chatForm.addEventListener('submit', (e) => {
    e.preventDefault();
    const text = chatInput.value;
    chatInput.value = '';
    handleUserCommand(text, false);
  });

  document.querySelectorAll('.prompt-chip').forEach(chip => {
    chip.addEventListener('click', () => handleUserCommand(chip.dataset.prompt, false));
  });

  document.getElementById('speakLastBtn').addEventListener('click', () => {
    const aiMsgs = appState.chatHistory.filter(m => m.sender === 'ai');
    if (aiMsgs.length > 0) JarvesVoice.speak(aiMsgs[aiMsgs.length - 1].text);
  });

  document.getElementById('clearChatBtn').addEventListener('click', async () => {
    const ok = await askConfirmation('চ্যাট হিস্ট্রি মুছুন', 'আপনি কি কনসোলের সব কথোপকথন মুছে ফেলতে চান?');
    if (ok) {
      appState.chatHistory = [];
      saveAppState();
      chatMessages.innerHTML = '';
      appendMessage('ai', 'কনসোল পরিষ্কার করা হয়েছে। নতুন নির্দেশ দিন।', 'System');
    }
  });

  // ================= SMART STUDY MODULE =================
  document.querySelectorAll('.tab-btn').forEach(btn => {
    btn.addEventListener('click', () => {
      document.querySelectorAll('.tab-btn').forEach(b => b.classList.remove('active'));
      document.querySelectorAll('.study-tab-content').forEach(c => c.classList.remove('active'));
      btn.classList.add('active');
      document.getElementById(`studytab-${btn.dataset.studytab}`).classList.add('active');
    });
  });

  // Load saved study profile into form
  document.getElementById('studyClass').value = studyState.profile.studentClass;
  document.getElementById('studyYear').value = studyState.profile.year;
  document.getElementById('studyBoard').value = studyState.profile.board;
  document.getElementById('studyGroup').value = studyState.profile.group;
  document.getElementById('studySubjectsInput').value = studyState.profile.subjectsRaw;
  document.getElementById('dailyStudyHours').value = studyState.profile.dailyHours;
  document.getElementById('examTargetDate').value = studyState.profile.examDate;

  document.getElementById('studyProfileForm').addEventListener('submit', (e) => {
    e.preventDefault();
    JarvesStudy.buildFullPlan({
      studentClass: document.getElementById('studyClass').value,
      year: document.getElementById('studyYear').value,
      board: document.getElementById('studyBoard').value,
      group: document.getElementById('studyGroup').value,
      subjectsRaw: document.getElementById('studySubjectsInput').value,
      dailyHours: document.getElementById('dailyStudyHours').value,
      examDate: document.getElementById('examTargetDate').value
    });
    renderStudyViews();
    showToast('বাৎসরিক ও দৈনিক স্টাডি রুটিন তৈরি হয়েছে!');
    document.querySelector('.tab-btn[data-studytab="routine"]').click();
  });

  // Syllabus Image Upload & AI Chapter Detection
  let syllabusBase64 = null;
  const syllabusInput = document.getElementById('syllabusImageInput');
  document.getElementById('selectSyllabusBtn').addEventListener('click', () => syllabusInput.click());
  document.getElementById('syllabusUploadBox').addEventListener('click', () => syllabusInput.click());

  syllabusInput.addEventListener('change', (e) => {
    const file = e.target.files[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      syllabusBase64 = reader.result;
      const img = document.getElementById('syllabusPreviewImg');
      img.src = syllabusBase64;
      img.classList.remove('hidden');
      document.getElementById('uploadPlaceholder').classList.add('hidden');
      document.getElementById('analyzeSyllabusBtn').disabled = false;
    };
    reader.readAsDataURL(file);
  });

  document.getElementById('analyzeSyllabusBtn').addEventListener('click', async () => {
    if (!syllabusBase64) return;
    const btn = document.getElementById('analyzeSyllabusBtn');
    btn.disabled = true;
    btn.textContent = '⏳ সিলেবাস বিশ্লেষণ হচ্ছে...';

    const res = await JarvesAI.ask({
      message: 'Extract subjects and chapter names from this syllabus image in Bengali/English.',
      mode: 'syllabus_scan',
      imageBase64: syllabusBase64
    });

    btn.disabled = false;
    btn.textContent = '🔍 AI দিয়ে অধ্যায় শনাক্ত করুন';

    const chapters = res.structured?.chapters || [];
    const listEl = document.getElementById('detectedChaptersList');
    listEl.innerHTML = '';

    if (chapters.length > 0) {
      JarvesStudy.appendDetectedChapters(chapters);
      chapters.forEach(ch => {
        const span = document.createElement('span');
        span.className = 'chapter-chip';
        span.textContent = ch;
        listEl.appendChild(span);
      });
      renderStudyViews();
      showToast(`${chapters.length}টি অধ্যায় শনাক্ত করে রুটিনে যুক্ত করা হয়েছে!`);
    } else {
      listEl.textContent = res.text;
    }
  });

  function renderStudyViews() {
    const st = JarvesStudy.getState();
    const prog = JarvesStudy.getProgress();

    document.getElementById('progressStatsText').textContent =
      `${prog.completed} / ${prog.total} অধ্যায় সম্পন্ন (${prog.percent}%) • কুইজ স্কোর: ${prog.quizStats.correct}/${prog.quizStats.attempted}`;
    document.getElementById('studyProgressBar').style.width = `${prog.percent}%`;

    // Dashboard mini widget
    const pendingCount = st.dailyTasks.filter(t => !t.done).length;
    document.getElementById('dashStudySummary').textContent =
      st.dailyTasks.length > 0 ? `${pendingCount}টি পড়া বাকি (${prog.percent}% সম্পন্ন)` : 'রুটিন সেট করা নেই';

    // Daily tasks list
    const dailyList = document.getElementById('dailyRoutineList');
    dailyList.innerHTML = '';
    if (st.dailyTasks.length === 0) {
      dailyList.innerHTML = '<p class="muted-text">প্রোফাইল ট্যাব থেকে বিষয় যুক্ত করে রুটিন তৈরি করুন।</p>';
    } else {
      st.dailyTasks.forEach(task => {
        const div = document.createElement('div');
        div.className = `task-item ${task.done ? 'done' : ''}`;
        div.innerHTML = `
          <div>
            <strong>${task.subject}</strong> — ${task.chapter}
            <br><small class="muted-text">⏰ ${task.timeSlot} • ⏱️ ${task.duration}</small>
          </div>
          <input type="checkbox" ${task.done ? 'checked' : ''} />
        `;
        div.querySelector('input').addEventListener('change', () => {
          JarvesStudy.toggleTaskDone(task.id);
          renderStudyViews();
        });
        dailyList.appendChild(div);
      });
    }

    // Yearly Roadmap
    const roadmapList = document.getElementById('yearlyRoadmapList');
    roadmapList.innerHTML = '';
    st.roadmap.forEach(r => {
      const div = document.createElement('div');
      div.className = 'task-item';
      div.innerHTML = `<div><strong>${r.phase}</strong><br><small class="muted-text">${r.details}</small></div>`;
      roadmapList.appendChild(div);
    });
  }

  document.getElementById('rescheduleBtn').addEventListener('click', () => {
    const result = JarvesStudy.rescheduleUnfinished();
    renderStudyViews();
    showToast(result.message);
  });

  document.getElementById('generateRevisionBtn').addEventListener('click', () => {
    JarvesStudy.generateYearlyRoadmap();
    renderStudyViews();
    showToast('Revision ও Exam Preparation রোডম্যাপ আপডেট করা হয়েছে!');
  });

  // Homework Helper
  document.getElementById('askHomeworkBtn').addEventListener('click', async () => {
    const q = document.getElementById('homeworkQuestion').value.trim();
    if (!q) return;
    const out = document.getElementById('homeworkAnswerBox');
    out.textContent = '⏳ সমাধান তৈরি হচ্ছে...';
    const res = await JarvesAI.ask({
      message: `Homework Helper (${JarvesStudy.getState().profile.studentClass}): ${q}`,
      mode: 'chat'
    });
    out.textContent = res.text;
  });

  // Smart Quiz
  document.getElementById('startQuizBtn').addEventListener('click', async () => {
    const topic = document.getElementById('quizTopicInput').value.trim() || 'সাধারণ বিজ্ঞান';
    const box = document.getElementById('quizContainer');
    box.innerHTML = '<p>⏳ কুইজ প্রশ্ন তৈরি হচ্ছে...</p>';

    const res = await JarvesAI.ask({ message: topic, mode: 'quiz' });
    const qData = res.structured;
    if (!qData) {
      box.textContent = res.text;
      return;
    }

    box.innerHTML = `<strong>প্রশ্ন: ${qData.question}</strong>`;
    qData.options.forEach((opt, idx) => {
      const btn = document.createElement('button');
      btn.className = 'quiz-option';
      btn.textContent = opt;
      btn.onclick = () => {
        const isRight = idx === qData.correctIndex;
        JarvesStudy.recordQuizResult(isRight);
        renderStudyViews();
        const feedback = document.createElement('p');
        feedback.className = 'mt-10';
        feedback.style.color = isRight ? 'var(--accent-green)' : 'var(--accent-amber)';
        feedback.textContent = (isRight ? '✅ সঠিক উত্তর! ' : '❌ ভুল উত্তর। ') + qData.explanation;
        box.appendChild(feedback);
        box.querySelectorAll('button').forEach(b => (b.disabled = true));
      };
      box.appendChild(btn);
    });
  });

  // ================= SMART PHONE ASSISTANT & REMINDERS =================
  function addReminder(title, isoTime) {
    appState.reminders.push({
      id: 'rem_' + Date.now(),
      title,
      time: isoTime,
      notified: false
    });
    saveAppState();
    renderReminders();
    logTaskHistory(`Reminder set: ${title}`);

    if ('Notification' in window && Notification.permission === 'default') {
      Notification.requestPermission();
    }
  }

  function renderReminders() {
    const list = document.getElementById('reminderList');
    list.innerHTML = '';

    const upcoming = appState.reminders.filter(r => !r.notified);
    document.getElementById('dashReminderSummary').textContent =
      upcoming.length > 0 ? `${upcoming[0].title}` : 'কোনো রিমাইন্ডার নেই';

    if (appState.reminders.length === 0) {
      list.innerHTML = '<p class="muted-text">কোনো রিমাইন্ডার সেট করা নেই।</p>';
      return;
    }

    appState.reminders.forEach(rem => {
      const div = document.createElement('div');
      div.className = `task-item ${rem.notified ? 'done' : ''}`;
      const formatted = new Date(rem.time).toLocaleString([], { dateStyle: 'short', timeStyle: 'short' });
      div.innerHTML = `
        <div>
          <strong>${rem.title}</strong>
          <br><small class="muted-text">⏰ ${formatted}</small>
        </div>
        <button class="icon-btn-sm">✕</button>
      `;
      div.querySelector('button').onclick = () => {
        appState.reminders = appState.reminders.filter(r => r.id !== rem.id);
        saveAppState();
        renderReminders();
      };
      list.appendChild(div);
    });
  }

  document.getElementById('reminderForm').addEventListener('submit', (e) => {
    e.preventDefault();
    const title = document.getElementById('reminderTitle').value.trim();
    const time = document.getElementById('reminderTime').value;
    if (!title || !time) return;
    addReminder(title, new Date(time).toISOString());
    document.getElementById('reminderTitle').value = '';
    showToast('রিমাইন্ডার যুক্ত হয়েছে!');
  });

  // Background Reminder Checker (Every 15s)
  setInterval(() => {
    const now = Date.now();
    let changed = false;
    appState.reminders.forEach(rem => {
      if (!rem.notified && new Date(rem.time).getTime() <= now) {
        rem.notified = true;
        changed = true;
        const alertMsg = `রিমাইন্ডার: ${rem.title}`;
        showToast(`⏰ ${alertMsg}`);
        JarvesVoice.speak(alertMsg);
        if ('Notification' in window && Notification.permission === 'granted') {
          new Notification('JARVES AI Reminder', { body: rem.title });
        }
      }
    });
    if (changed) {
      saveAppState();
      renderReminders();
    }
  }, 15000);

  // Local File & Photo Search / Inspector
  document.getElementById('deviceFileSearchInput').addEventListener('change', (e) => {
    const files = Array.from(e.target.files || []);
    const container = document.getElementById('deviceFileResults');
    container.innerHTML = '';
    files.forEach(file => {
      const div = document.createElement('div');
      div.className = 'task-item';
      div.innerHTML = `<div><strong>📄 ${file.name}</strong><br><small class="muted-text">${(file.size / 1024).toFixed(1)} KB • ${file.type || 'File'}</small></div>`;
      container.appendChild(div);
    });
    if (files.length > 0) logTaskHistory(`Inspected ${files.length} local file(s)`);
  });

  function renderTaskHistory() {
    const box = document.getElementById('phoneTaskHistory');
    box.innerHTML = '';
    if (appState.taskHistory.length === 0) {
      box.innerHTML = '<p class="muted-text">কোনো টাস্ক হিস্ট্রি নেই।</p>';
      return;
    }
    appState.taskHistory.forEach(item => {
      const div = document.createElement('div');
      div.className = 'task-item';
      div.innerHTML = `<span>${item.action}</span><small class="muted-text">${item.time}</small>`;
      box.appendChild(div);
    });
  }

  document.getElementById('clearTaskHistoryBtn').addEventListener('click', () => {
    appState.taskHistory = [];
    saveAppState();
    renderTaskHistory();
  });

  // ================= PERSONAL MEMORY & CUSTOM COMMANDS =================
  function renderMemories() {
    const list = document.getElementById('memoryList');
    list.innerHTML = '';
    appState.memories.forEach(mem => {
      const div = document.createElement('div');
      div.className = 'task-item';
      div.innerHTML = `
        <div><strong>${mem.key}:</strong> ${mem.value}</div>
        <button class="icon-btn-sm">🗑️</button>
      `;
      div.querySelector('button').onclick = async () => {
        const ok = await askConfirmation('মেমোরি মুছুন', `"${mem.key}" তথ্যটি কি মুছে ফেলতে চান?`);
        if (ok) {
          appState.memories = appState.memories.filter(m => m.id !== mem.id);
          saveAppState();
          renderMemories();
        }
      };
      list.appendChild(div);
    });
  }

  document.getElementById('memoryForm').addEventListener('submit', (e) => {
    e.preventDefault();
    const key = document.getElementById('memoryKey').value.trim();
    const value = document.getElementById('memoryValue').value.trim();
    if (!key || !value) return;
    appState.memories.unshift({ id: 'm_' + Date.now(), key, value });
    saveAppState();
    renderMemories();
    document.getElementById('memoryKey').value = '';
    document.getElementById('memoryValue').value = '';
    showToast('মেমোরিতে সংরক্ষণ করা হয়েছে!');
  });

  function renderCustomCommands() {
    const list = document.getElementById('customCommandsList');
    list.innerHTML = '';
    appState.customCommands.forEach(cmd => {
      const div = document.createElement('div');
      div.className = 'task-item';
      div.innerHTML = `
        <div>
          <strong>🎙️ "${cmd.trigger}"</strong>
          <br><small class="muted-text">উত্তর: ${cmd.response}</small>
        </div>
        <button class="icon-btn-sm">🗑️</button>
      `;
      div.querySelector('button').onclick = () => {
        appState.customCommands = appState.customCommands.filter(c => c.id !== cmd.id);
        saveAppState();
        renderCustomCommands();
      };
      list.appendChild(div);
    });
  }

  document.getElementById('customCommandForm').addEventListener('submit', (e) => {
    e.preventDefault();
    const trigger = document.getElementById('cmdTrigger').value.trim();
    const actionType = document.getElementById('cmdActionType').value;
    const response = document.getElementById('cmdResponse').value.trim();
    if (!trigger || !response) return;

    appState.customCommands.unshift({
      id: 'c_' + Date.now(),
      trigger,
      actionType,
      response
    });
    saveAppState();
    renderCustomCommands();
    document.getElementById('cmdTrigger').value = '';
    document.getElementById('cmdResponse').value = '';
    showToast('কাস্টম ভয়েস কমান্ড যুক্ত হয়েছে!');
  });

  // ================= SETTINGS & DATA MANAGEMENT =================
  document.getElementById('settingsForm').addEventListener('submit', (e) => {
    e.preventDefault();
    appState.settings.userName = document.getElementById('settingUserName').value.trim() || 'User';
    appState.settings.wakeCode = document.getElementById('settingWakeCode').value.trim() || 'jarves wake up';
    appState.settings.sleepCode = document.getElementById('settingSleepCode').value.trim() || 'jarves sleep';
    appState.settings.voiceLang = document.getElementById('settingVoiceLang').value;
    appState.settings.ttsVoice = document.getElementById('settingTtsVoice').value;
    appState.settings.theme = document.getElementById('settingTheme').value;

    JarvesVoice.setLanguage(appState.settings.voiceLang);
    JarvesVoice.setVoiceURI(appState.settings.ttsVoice);

    saveAppState();
    applySettingsToUI();
    showToast('সব সেটিংস সংরক্ষিত হয়েছে!');
  });

  ['modStudyToggle', 'modPhoneToggle', 'modMemoryToggle', 'modTtsToggle'].forEach(id => {
    document.getElementById(id).addEventListener('change', () => {
      appState.settings.modules.study = document.getElementById('modStudyToggle').checked;
      appState.settings.modules.phone = document.getElementById('modPhoneToggle').checked;
      appState.settings.modules.memory = document.getElementById('modMemoryToggle').checked;
      appState.settings.modules.tts = document.getElementById('modTtsToggle').checked;
      JarvesVoice.setTtsEnabled(appState.settings.modules.tts);
      saveAppState();
      applySettingsToUI();
    });
  });

  document.getElementById('exportDataBtn').addEventListener('click', () => {
    const payload = {
      appState,
      studyState: JarvesStudy.getState(),
      exportedAt: new Date().toISOString()
    };
    const blob = new Blob([JSON.stringify(payload, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'jarves-ai-backup.json';
    a.click();
    URL.revokeObjectURL(url);
  });

  document.getElementById('resetAllDataBtn').addEventListener('click', async () => {
    const ok = await askConfirmation(
      'সব ডেটা মুছে ফেলুন (Factory Reset)',
      'সতর্কতা: আপনার সব স্টাডি রুটিন, মেমোরি, কাস্টম কমান্ড ও সেটিংস স্থায়ীভাবে মুছে যাবে। আপনি কি নিশ্চিত?'
    );
    if (ok) {
      localStorage.clear();
      location.reload();
    }
  });

  // Initial Render & Backend Health Check
  applySettingsToUI();
  renderStudyViews();
  renderReminders();
  renderTaskHistory();
  renderMemories();
  renderCustomCommands();

  if (appState.chatHistory.length === 0) {
    appendMessage(
      'ai',
      `স্বাগতম ${appState.settings.userName}! আমি JARVES AI — আপনার ব্যক্তিগত AI Assistant ও Smart Study Planner।
চালু করতে "${appState.settings.wakeCode}" বলুন অথবা নিচের বক্সে বাংলা বা ইংরেজিতে লিখুন।`,
      'JARVES Core'
    );
  } else {
    appState.chatHistory.forEach(m => {
      const div = document.createElement('div');
      div.className = `msg ${m.sender === 'user' ? 'msg-user' : 'msg-ai'}`;
      div.textContent = m.text;
      chatMessages.appendChild(div);
    });
  }

  JarvesAI.checkBackendHealth().then(status => {
    const label = document.getElementById('backendStatusText');
    if (status.configured) {
      label.textContent = `AI Cloud: Connected (${status.provider})`;
    } else if (status.reachable) {
      label.textContent = 'AI Engine: Hybrid Mode (Set API Key in Netlify)';
    } else {
      label.textContent = 'AI Engine: Local Offline Mode';
    }
  });

  // Register PWA Service Worker
  if ('serviceWorker' in navigator) {
    navigator.serviceWorker.register('service-worker.js').catch(() => {});
  }
});
