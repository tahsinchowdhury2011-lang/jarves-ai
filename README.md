# JARVES AI — Personal AI Assistant & Smart Study Planner (v1.0 MVP)

**JARVES AI** একটি আধুনিক, Futuristic Dark-Mode ভিত্তিক Personal AI Assistant ও Smart Study Planner Web App / PWA, যা HTML, CSS এবং Modular JavaScript দিয়ে তৈরি এবং Netlify-তে হোস্ট করার জন্য সম্পূর্ণ প্রস্তুত।

---

## ১. প্রজেক্ট ফাইল স্ট্রাকচার (Project Structure)

```text
jarves-ai-webapp/
├── index.html                      # মূল PWA ও ড্যাশবোর্ড ইন্টারফেস
├── style.css                       # Futuristic Glassmorphism ও Responsive ডিজাইন
├── ai.js                           # Secure Netlify Backend ও Hybrid AI ইঞ্জিন
├── voice.js                        # Speech Recognition (STT) ও Text-to-Speech (TTS)
├── study.js                        # Smart Study, Syllabus Scanner, Routine ও Quiz লজিক
├── script.js                       # মূল অ্যাপ কন্ট্রোলার, Memory, Reminder ও Security Modal
├── manifest.json                   # PWA ইনস্টলেশন ম্যানিফেস্ট
├── service-worker.js               # অফলাইন ক্যাশিং ও PWA সাপোর্ট
├── netlify.toml                    # Netlify বিল্ড ও ফাংশন কনফিগারেশন
├── assets/
│   └── icon.svg                    # অ্যাপ আইকন
└── netlify/
    └── functions/
        └── jarves-ai.js            # নিরাপদ Serverless AI ফাংশন (API Key সুরক্ষিত রাখে)
```

---

## ২. Android মোবাইল দিয়ে Netlify-তে Deploy করার সম্পূর্ণ নির্দেশনা (বাংলায়)

আপনার হাতে ল্যাপটপ বা পিসি না থাকলেও শুধুমাত্র **Android মোবাইল** ব্যবহার করে মাত্র ৫ মিনিটে JARVES AI লাইভ করতে পারবেন:

### ধাপ ১: ZIP ফাইল আনজিপ (Extract) করুন
1. ডাউনলোড করা `jarves-ai-webapp.zip` ফাইলটি আপনার ফোনের **Files (ফাইল ম্যানেজার)** অ্যাপে খুলুন।
2. ফাইলটির ওপর চাপ দিয়ে **Extract / Unzip** করুন। ভেতরে `jarves-ai-webapp` নামে একটি ফোল্ডার পাবেন।

### ধাপ ২: GitHub-এ ফাইল আপলোড করুন (Serverless Function সহ ডিপ্লয়ের জন্য সেরা পদ্ধতি)
1. মোবাইলের Chrome ব্রাউজারে [github.com](https://github.com) ওপেন করে লগইন বা নতুন অ্যাকাউন্ট খুলুন।
2. ডানদিকের **`+`** আইকনে চাপ দিয়ে **New repository** সিলেক্ট করুন।
3. Repository name দিন: `jarves-ai` এবং **Create repository** চাপুন।
4. এরপর **uploading an existing file** লিংকে ক্লিক করুন।
5. আপনার আনজিপ করা `jarves-ai-webapp` ফোল্ডারের **ভেতরের সব ফাইল ও ফোল্ডার** (`index.html`, `style.css`, `ai.js`, `voice.js`, `study.js`, `script.js`, `manifest.json`, `service-worker.js`, `netlify.toml`, `assets`, `netlify`) সিলেক্ট করে আপলোড করুন এবং নিচে **Commit changes** চাপুন।

### ধাপ ৩: Netlify-তে সাইট লাইভ করুন
1. Chrome ব্রাউজারে [app.netlify.com](https://app.netlify.com) ওপেন করে **Sign up with GitHub** দিয়ে লগইন করুন।
2. **Add new site** → **Import an existing project** → **GitHub** সিলেক্ট করুন।
3. আপনার `jarves-ai` রিপোজিটরিটি সিলেক্ট করুন।
4. সব সেটিংস অটোমেটিক `netlify.toml` থেকে নিয়ে নেবে। নিচে **Deploy site** বাটনে চাপুন।
5. ৩০ সেকেন্ডের মধ্যে আপনার অ্যাপটি একটি লাইভ `https://...netlify.app` লিংকে চালু হয়ে যাবে!

### ধাপ ৪: নিরাপদভাবে AI API Key যুক্ত করুন (Security)
API Key কখনোই HTML বা JS ফাইলে রাখবেন না। Netlify-তে সেট করতে:
1. [aistudio.google.com](https://aistudio.google.com) থেকে একটি ফ্রি **Gemini API Key** তৈরি করুন।
2. Netlify ড্যাশবোর্ডে আপনার সাইটের ভেতরে **Site configuration** → **Environment variables** এ যান।
3. **Add a variable** চাপুন:
   - **Key:** `GEMINI_API_KEY`
   - **Value:** আপনার কপি করা API Key পেস্ট করুন।
4. এরপর **Deploys** ট্যাবে গিয়ে **Trigger deploy** → **Deploy site** চাপুন। এখন আপনার JARVES AI ফুল ক্লাউড AI ও সিলেবাস স্ক্যানারসহ কাজ করবে!

### ধাপ ৫: মোবাইলে অ্যাপ হিসেবে ইনস্টল (PWA)
1. Chrome ব্রাউজারে আপনার Netlify লিংকটি ওপেন করুন।
2. উপরে ডানদিকের **Three Dots (⋮)** মেনুতে চাপ দিয়ে **Add to Home screen / Install app** সিলেক্ট করুন।
3. ফোনের হোম স্ক্রিনে **JARVES AI** অ্যাপ আইকন চলে আসবে।

---

## ৩. ভবিষ্যতে Android APK অ্যাপে রূপান্তর করার গাইড

এই প্রজেক্টটি এমনভাবে তৈরি করা হয়েছে যাতে পরবর্তীতে সহজেই **Capacitor** বা **Android Studio** দিয়ে নেটিভ `.apk` তৈরি করা যায়:
1. প্রজেক্ট ফোল্ডারে `npm init -y` এবং `npm install @capacitor/core @capacitor/cli @capacitor/android` চালান।
2. `npx cap init "JARVES AI" "com.jarves.assistant" --web-dir="."` রান করুন।
3. `npx cap add android` এবং `npx cap open android` দিয়ে Android Studio-তে ওপেন করে ফোনের Call, SMS, Flashlight ও App Launcher এর জন্য Native Plugin যুক্ত করুন এবং **Build APK** তৈরি করুন।
