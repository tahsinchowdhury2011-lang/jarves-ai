/**
 * JARVES AI - Smart Study & Year Planner Module
 * Handles Academic Profile, Syllabus Parsing, Yearly/Monthly/Daily Routine, Rescheduling, Homework & Quiz
 */

const JarvesStudy = (() => {
  const STORAGE_KEY = 'jarves_study_data_v1';

  let state = {
    profile: {
      studentClass: 'SSC / Class 9-10',
      year: '2026',
      board: 'Dhaka',
      group: 'Science',
      subjectsRaw: '',
      dailyHours: 5,
      examDate: ''
    },
    chapters: [],     // { id, subject, chapter, done, priority }
    dailyTasks: [],   // { id, subject, chapter, duration, timeSlot, done }
    roadmap: [],      // { month, focus, milestone }
    quizStats: { attempted: 0, correct: 0 }
  };

  function load() {
    try {
      const saved = localStorage.getItem(STORAGE_KEY);
      if (saved) state = { ...state, ...JSON.parse(saved) };
    } catch (e) {
      console.error('Failed to load study state', e);
    }
    return state;
  }

  function save() {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
  }

  function parseSubjectsAndChapters(rawText) {
    const items = [];
    if (!rawText || !rawText.trim()) return items;

    const blocks = rawText.split('|');
    blocks.forEach(block => {
      const parts = block.split(':');
      if (parts.length >= 2) {
        const subject = parts[0].trim();
        const chaps = parts.slice(1).join(':').split(',');
        chaps.forEach(ch => {
          const cleanCh = ch.trim();
          if (cleanCh) {
            items.push({
              id: 'ch_' + Math.random().toString(36).slice(2, 9),
              subject,
              chapter: cleanCh,
              done: false
            });
          }
        });
      } else {
        const cleanSub = block.trim();
        if (cleanSub) {
          items.push({
            id: 'ch_' + Math.random().toString(36).slice(2, 9),
            subject: cleanSub,
            chapter: 'সম্পূর্ণ সিলেবাস ও অনুশীলনী',
            done: false
          });
        }
      }
    });
    return items;
  }

  function buildFullPlan(profileData) {
    state.profile = { ...state.profile, ...profileData };
    const parsed = parseSubjectsAndChapters(profileData.subjectsRaw);

    if (parsed.length > 0) {
      state.chapters = parsed;
    } else if (state.chapters.length === 0) {
      // Default starter syllabus if user left text blank
      state.chapters = [
        { id: 'ch_1', subject: 'Physics', chapter: 'অধ্যায় ১: ভৌত রাশি ও পরিমাপ', done: false },
        { id: 'ch_2', subject: 'Mathematics', chapter: 'অধ্যায় ২: সেট ও ফাংশন', done: false },
        { id: 'ch_3', subject: 'Chemistry', chapter: 'অধ্যায় ৩: পদার্থের গঠন', done: false },
        { id: 'ch_4', subject: 'English', chapter: 'Grammar: Right Form of Verbs', done: false }
      ];
    }

    generateDailyRoutine();
    generateYearlyRoadmap();
    save();
    return state;
  }

  function generateDailyRoutine() {
    const pending = state.chapters.filter(c => !c.done);
    const hours = Math.max(1, Number(state.profile.dailyHours) || 4);
    const slotsCount = Math.min(pending.length, Math.max(2, Math.floor(hours / 1.2)));
    const minutesPerSlot = Math.round((hours * 60) / Math.max(1, slotsCount));

    const startHours = [7, 10, 16, 19, 21];
    state.dailyTasks = pending.slice(0, slotsCount).map((item, idx) => {
      const hr = startHours[idx % startHours.length];
      const timeLabel = `${hr > 12 ? hr - 12 : hr}:00 ${hr >= 12 ? 'PM' : 'AM'}`;
      return {
        id: 'task_' + item.id,
        chapterId: item.id,
        subject: item.subject,
        chapter: item.chapter,
        duration: `${minutesPerSlot} মিনিট`,
        timeSlot: timeLabel,
        done: false
      };
    });
    save();
    return state.dailyTasks;
  }

  function generateYearlyRoadmap() {
    const total = state.chapters.length;
    const months = [
      'মাস ১-৩: ভিত্তি ও মূল অধ্যায় শেষ করা',
      'মাস ৪-৬: মধ্যবর্তী অধ্যায় ও নোট তৈরি',
      'মাস ৭-৯: সম্পূর্ণ সিলেবাস সমাপ্তি ও ১ম রিভিশন',
      'মাস ১০-১১: বোর্ড প্রশ্ন সমাধান ও মডেল টেস্ট',
      'মাস ১২: চূড়ান্ত রিভিশন ও Exam Preparation'
    ];

    state.roadmap = months.map((title, idx) => {
      const sliceStart = Math.floor((idx * total) / months.length);
      const sliceEnd = Math.floor(((idx + 1) * total) / months.length);
      const assigned = state.chapters.slice(sliceStart, Math.max(sliceStart + 1, sliceEnd));
      const summary = assigned.map(a => `${a.subject} (${a.chapter})`).join(', ') || 'রিভিশন ও অনুশীলন';
      return {
        phase: title,
        details: summary
      };
    });
    save();
    return state.roadmap;
  }

  function toggleTaskDone(taskId) {
    const task = state.dailyTasks.find(t => t.id === taskId);
    if (!task) return;
    task.done = !task.done;

    const ch = state.chapters.find(c => c.id === task.chapterId);
    if (ch) ch.done = task.done;

    save();
    return state;
  }

  function rescheduleUnfinished() {
    // Moves unfinished tasks to the top of tomorrow's schedule and rebalances
    const unfinished = state.dailyTasks.filter(t => !t.done);
    if (unfinished.length === 0) {
      generateDailyRoutine();
      return { rescheduledCount: 0, message: 'আজকের সব পড়া সম্পন্ন! পরবর্তী অধ্যায়গুলো দিয়ে নতুন রুটিন সাজানো হয়েছে।' };
    }

    // Reorder chapters so unfinished ones appear first
    const unfinishedIds = new Set(unfinished.map(u => u.chapterId));
    state.chapters.sort((a, b) => (unfinishedIds.has(b.id) ? 1 : 0) - (unfinishedIds.has(a.id) ? 1 : 0));
    generateDailyRoutine();
    return {
      rescheduledCount: unfinished.length,
      message: `বাকি থাকা ${unfinished.length}টি বিষয় অগ্রাধিকার দিয়ে নতুন রুটিনে পুনরায় সাজানো হয়েছে।`
    };
  }

  function appendDetectedChapters(chapterNames) {
    chapterNames.forEach(name => {
      state.chapters.push({
        id: 'ch_' + Math.random().toString(36).slice(2, 9),
        subject: 'Scanned Syllabus',
        chapter: name,
        done: false
      });
    });
    generateDailyRoutine();
    generateYearlyRoadmap();
    save();
  }

  function recordQuizResult(isCorrect) {
    state.quizStats.attempted += 1;
    if (isCorrect) state.quizStats.correct += 1;
    save();
  }

  function getProgress() {
    const total = state.chapters.length;
    const completed = state.chapters.filter(c => c.done).length;
    const percent = total === 0 ? 0 : Math.round((completed / total) * 100);
    return { total, completed, percent, quizStats: state.quizStats };
  }

  return {
    load,
    getState: () => state,
    buildFullPlan,
    generateDailyRoutine,
    generateYearlyRoadmap,
    toggleTaskDone,
    rescheduleUnfinished,
    appendDetectedChapters,
    recordQuizResult,
    getProgress
  };
})();
