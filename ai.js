/**
 * JARVES AI - Neural Intelligence & Secure Netlify Function Bridge
 * Security Rule: Never store API keys in frontend JS. All LLM calls route through /.netlify/functions/jarves-ai
 */

const JarvesAI = (() => {
  const ENDPOINT = '/.netlify/functions/jarves-ai';
  let backendConnected = false;

  async function checkBackendHealth() {
    try {
      const res = await fetch(ENDPOINT, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ action: 'health' })
      });
      if (!res.ok) throw new Error('Offline');
      const data = await res.json();
      backendConnected = Boolean(data.configured);
      return {
        reachable: true,
        configured: Boolean(data.configured),
        provider: data.provider || 'Netlify Function'
      };
    } catch (err) {
      backendConnected = false;
      return { reachable: false, configured: false, provider: 'Local Hybrid Engine' };
    }
  }

  /**
   * Sends natural language query + context (study plan, memories, settings) to secure backend
   * Falls back gracefully to an intelligent local rule-based assistant if API key is not yet set on Netlify.
   */
  async function ask({ message, mode = 'chat', imageBase64 = null, context = {} }) {
    try {
      const res = await fetch(ENDPOINT, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          action: mode,
          message,
          imageBase64,
          context
        })
      });

      if (res.ok) {
        const data = await res.json();
        if (data && data.reply) {
          backendConnected = true;
          return {
            text: data.reply,
            source: data.source || 'Cloud AI',
            structured: data.structured || null
          };
        }
      }
    } catch (err) {
      // Fallback handled transparently below
    }

    return generateLocalIntelligentResponse(message, mode, context);
  }

  /**
   * Transparent Local Assistant Engine (Works 100% offline/without API key for core tasks)
   */
  function generateLocalIntelligentResponse(message, mode, context) {
    const q = (message || '').trim().toLowerCase();
    const userName = context.userName || 'বন্ধু';
    const memories = context.memories || [];
    const dailyTasks = context.dailyTasks || [];

    if (mode === 'syllabus_scan') {
      return {
        text: 'সিলেবাসের ছবিটি রিসিভ করা হয়েছে। Live AI OCR বিশ্লেষণের জন্য Netlify Environment Variables-এ GEMINI_API_KEY বা OPENAI_API_KEY যুক্ত করুন। আপাতত নিচের নমুনা অধ্যায়গুলো যুক্ত করা হলো—আপনি চাইলে সম্পাদনা করতে পারেন।',
        source: 'Local Fallback',
        structured: {
          chapters: [
            'অধ্যায় ১: মৌলিক ধারণা ও পরিচিতি',
            'অধ্যায় ২: তাত্ত্বিক বিশ্লেষণ ও সূত্রাবলি',
            'অধ্যায় ৩: ব্যবহারিক প্রয়োগ ও অনুশীলনী',
            'অধ্যায় ৪: বোর্ড প্রশ্ন ও মডেল টেস্ট'
          ]
        }
      };
    }

    if (mode === 'quiz') {
      const topic = message || 'সাধারণ বিজ্ঞান ও প্রযুক্তি';
      return {
        text: `${topic} বিষয়ের ওপর কুইজ প্রস্তুত করা হয়েছে।`,
        source: 'Local Quiz Engine',
        structured: {
          question: `${topic} — নিচের কোনটি সঠিক বৈজ্ঞানিক/তাত্ত্বিক নীতি নির্দেশ করে?`,
          options: [
            'ক) নিয়মিত অনুশীলন ও পুনরাবৃত্তি স্মৃতিশক্তি দীর্ঘস্থায়ী করে',
            'খ) সিলেবাস বিশ্লেষণ ছাড়া এলোমেলো পড়াশোনা',
            'গ) রিভিশন ছাড়া শুধু নতুন অধ্যায় পড়া',
            'ঘ) উপরের কোনোটিই নয়'
          ],
          correctIndex: 0,
          explanation: 'সঠিক উত্তর (ক): Spaced Repetition ও নিয়মিত রিভিশন পরীক্ষার প্রস্তুতিতে সবচেয়ে কার্যকর।'
        }
      };
    }

    // Study routine inquiry
    if (q.includes('পড়া') || q.includes('রুটিন') || q.includes('study') || q.includes('routine')) {
      if (dailyTasks.length === 0) {
        return {
          text: `${userName}, আপনার কোনো সক্রিয় স্টাডি রুটিন এখনো সেট করা নেই। বাম পাশের "Smart Study" মডিউলে গিয়ে আপনার শ্রেণি, বোর্ড ও বিষয় দিলে আমি পুরো বছরের এবং প্রতিদিনের রুটিন তৈরি করে দেব।`,
          source: 'Local Assistant'
        };
      }
      const pending = dailyTasks.filter(t => !t.done);
      const list = pending.slice(0, 4).map((t, i) => `${i + 1}. ${t.subject} — ${t.chapter} (${t.duration})`).join('\n');
      return {
        text: `${userName}, আজ আপনার ${pending.length}টি পড়া বাকি আছে:
${list || 'সব পড়া সম্পন্ন হয়েছে! অভিনন্দন!'}`,
        source: 'Local Assistant'
      };
    }

    // Memory recall
    if (q.includes('মেমোরি') || q.includes('মনে রাখ') || q.includes('memory')) {
      if (memories.length === 0) {
        return {
          text: 'আপনার পার্সোনাল মেমোরিতে এখনো কোনো তথ্য সংরক্ষিত নেই। "Memory" ট্যাব থেকে আপনার পছন্দ বা লক্ষ্য সেভ করতে পারেন।',
          source: 'Local Assistant'
        };
      }
      const memText = memories.map(m => `• ${m.key}: ${m.value}`).join('\n');
      return {
        text: `আপনার সংরক্ষিত পার্সোনাল মেমোরি:
${memText}`,
        source: 'Local Assistant'
      };
    }

    // Greeting
    if (q.includes('কেমন আছ') || q.includes('hello') || q.includes('hi') || q.includes('হ্যালো')) {
      return {
        text: `হ্যালো ${userName}! আমি JARVES AI। আপনার পড়াশোনার পরিকল্পনা, রিমাইন্ডার বা যেকোনো প্রশ্নে সাহায্য করতে আমি প্রস্তুত। বলুন, কীভাবে সাহায্য করতে পারি?`,
        source: 'Local Assistant'
      };
    }

    return {
      text: `আমি আপনার বার্তাটি বুঝেছি: "${message}"।

[নোট: পূর্ণাঙ্গ Generative AI কথোপকথনের জন্য Netlify-তে GEMINI_API_KEY সেট করুন। বর্তমানে রুটিন, রিমাইন্ডার, কাস্টম কমান্ড ও মেমোরি মডিউল সম্পূর্ণ সক্রিয় আছে।]`,
      source: 'Local Hybrid Engine'
    };
  }

  return {
    checkBackendHealth,
    ask,
    isBackendConnected: () => backendConnected
  };
})();
