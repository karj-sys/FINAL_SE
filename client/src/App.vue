<template>
  <div class="container">
    <header class="header-section">
      <h1>Growth & Discipline Tracker<span class="accent">AI</span></h1>
      
    </header>

    <Transition name="slide-fade">
      <div v-if="error" class="alert-box">
        <span class="error-icon">⚠️</span> {{ error }}
      </div>
    </Transition>

    <section class="glass-card main-input">
      <div class="input-row">
        <div class="input-group">
          <label>Habit / Activity</label>
          <input 
            v-model="form.activity" 
            placeholder="e.g., Solving LeetCode" 
            :disabled="loading"
            @keyup.enter="submitHabit"
          />
        </div>
        <div class="input-group">
          <label>Duration</label>
          <input 
            v-model="form.duration" 
            placeholder="e.g., 1.5 Hours" 
            :disabled="loading"
            @keyup.enter="submitHabit"
          />
        </div>
      </div>
      
      <button @click="submitHabit" :disabled="loading" class="submit-btn">
        <span v-if="loading" class="loader"></span>
        <span v-else>Analyze with AI</span>
      </button>
    </section>

    <Transition name="zoom">
      <section v-if="latestAdvice" class="glass-card advice-box highlight-teal">
        <div class="advice-header">
          <span class="ai-badge">AI ADVISOR</span>
        </div>
        <p class="advice-text">"{{ latestAdvice }}"</p>
      </section>
    </Transition>

    <section class="history-section">
      <h2>Activity Log</h2>
      <div class="history-container" v-if="history.length > 0">
        <div v-for="(item, index) in history" :key="index" class="history-item">
          <div class="item-header">
            <span class="activity-name">{{ item.activity }}</span>
            <span class="activity-time">{{ item.duration }}</span>
          </div>
          <p class="history-advice">{{ item.advice }}</p>
          <span class="date-stamp">{{ formatDate(item.created_at) }}</span>
        </div>
      </div>
      <div v-else class="empty-state">
        No activities logged yet. Start your discipline journey today.
      </div>
    </section>
  </div>
</template>

<script setup>
import { ref, onMounted } from 'vue';
import axios from 'axios';

// State Management
const form = ref({ activity: '', duration: '', user_id: 1 });
const history = ref([]);
const latestAdvice = ref('');
const loading = ref(false);
const error = ref('');

// Base API URL
const API_URL = 'http://localhost:3000/api';

// Fetch History from Backend
const fetchHistory = async () => {
  try {
    const res = await axios.get(`${API_URL}/history`);
    history.value = res.data;
  } catch (err) {
    console.error("Fetch Error:", err);
  }
};

// Form Submission & Validation
const submitHabit = async () => {
  // Front-end Validation
  if (!form.value.activity.trim() || !form.value.duration.trim()) {
    error.value = "Both fields are required to analyze progress.";
    setTimeout(() => error.value = '', 4000);
    return;
  }

  error.value = '';
  loading.value = true;

  try {
    const res = await axios.post(`${API_URL}/habits`, form.value);
    
    // Update local state with response
    latestAdvice.value = res.data.advice;
    
    // Clear form
    form.value.activity = '';
    form.value.duration = '';
    
    // Refresh History
    await fetchHistory();
  } catch (err) {
    console.error("Submit Error:", err);
    error.value = err.response?.data?.error || "Server connection failed.";
  } finally {
    loading.value = false;
  }
};

// Date Formatter
const formatDate = (dateString) => {
  if (!dateString) return '';
  const date = new Date(dateString);
  return date.toLocaleDateString() + ' ' + date.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
};

// Load history on mount
onMounted(fetchHistory);
</script>

<style>
@import url('https://fonts.googleapis.com/css2?family=Plus+Jakarta+Sans:wght@300;400;600;700&display=swap');

:root {
  --teal-accent: #4fd1c5;
  --glass-bg: rgba(255, 255, 255, 0.05);
  --glass-border: rgba(255, 255, 255, 0.1);
  --bg-dark: #0f172a;
}

* { box-sizing: border-box; }

body {
  background: radial-gradient(circle at 0% 0%, #1e293b 0%, #0f172a 100%);
  color: #f8fafc;
  font-family: 'Plus Jakarta Sans', sans-serif;
  margin: 0;
  min-height: 100vh;
}

.container { max-width: 680px; margin: 0 auto; padding: 50px 20px; }

/* Header Styling */
.header-section { text-align: center; margin-bottom: 40px; }
h1 { font-size: 2.8rem; font-weight: 800; margin: 0; letter-spacing: -2px; }
.accent { color: var(--teal-accent); text-shadow: 0 0 20px rgba(79, 209, 197, 0.4); }
.subtitle { opacity: 0.5; font-weight: 300; letter-spacing: 2px; text-transform: uppercase; font-size: 0.8rem; margin-top: 10px; }

/* Glass Card Global */
.glass-card {
  background: var(--glass-bg);
  backdrop-filter: blur(15px);
  -webkit-backdrop-filter: blur(15px);
  border: 1px solid var(--glass-border);
  border-radius: 28px;
  padding: 30px;
  box-shadow: 0 20px 40px rgba(0,0,0,0.4);
  margin-bottom: 30px;
}

/* Form Styling */
.input-row { display: grid; grid-template-columns: 1fr 1fr; gap: 20px; margin-bottom: 25px; }
.input-group { display: flex; flex-direction: column; gap: 8px; }
label { font-size: 0.75rem; font-weight: 600; text-transform: uppercase; color: var(--teal-accent); letter-spacing: 1px; }

input {
  background: rgba(0, 0, 0, 0.2);
  border: 1px solid var(--glass-border);
  border-radius: 14px;
  padding: 14px 18px;
  color: white;
  font-size: 1rem;
  transition: all 0.3s ease;
}

input:focus { outline: none; border-color: var(--teal-accent); box-shadow: 0 0 10px rgba(79, 209, 197, 0.2); }

/* Buttons */
.submit-btn {
  width: 100%;
  padding: 16px;
  background: var(--teal-accent);
  color: var(--bg-dark);
  border: none;
  border-radius: 14px;
  font-weight: 700;
  font-size: 1rem;
  cursor: pointer;
  transition: 0.3s;
  display: flex;
  justify-content: center;
  align-items: center;
}

.submit-btn:hover { transform: translateY(-3px); box-shadow: 0 10px 20px rgba(79, 209, 197, 0.3); }
.submit-btn:disabled { opacity: 0.6; cursor: not-allowed; transform: none; }

/* Advice Box */
.highlight-teal { border-left: 5px solid var(--teal-accent); background: rgba(79, 209, 197, 0.08); }
.ai-badge { font-size: 0.65rem; background: var(--teal-accent); color: var(--bg-dark); padding: 4px 8px; border-radius: 6px; font-weight: 800; }
.advice-text { font-size: 1.1rem; line-height: 1.6; font-style: italic; margin-top: 15px; font-weight: 300; }

/* History List */
h2 { font-size: 1.5rem; margin-bottom: 20px; font-weight: 700; }
.history-container { display: flex; flex-direction: column; gap: 15px; }
.history-item {
  background: var(--glass-bg);
  border: 1px solid var(--glass-border);
  border-radius: 18px;
  padding: 20px;
  transition: 0.3s;
}
.history-item:hover { background: rgba(255, 255, 255, 0.08); transform: scale(1.02); }

.item-header { display: flex; justify-content: space-between; align-items: center; margin-bottom: 10px; }
.activity-name { color: var(--teal-accent); font-weight: 700; font-size: 1.1rem; }
.activity-time { font-size: 0.85rem; opacity: 0.6; }
.history-advice { font-size: 0.9rem; opacity: 0.8; line-height: 1.4; margin-bottom: 10px; }
.date-stamp { font-size: 0.7rem; opacity: 0.3; text-transform: uppercase; }

/* Alerts */
.alert-box {
  background: rgba(245, 101, 101, 0.15);
  border: 1px solid rgba(245, 101, 101, 0.4);
  color: #feb2b2;
  padding: 15px;
  border-radius: 14px;
  margin-bottom: 25px;
  text-align: center;
}

/* Animations */
.slide-fade-enter-active, .zoom-enter-active { transition: all 0.4s ease-out; }
.slide-fade-enter-from { opacity: 0; transform: translateY(-20px); }
.zoom-enter-from { opacity: 0; transform: scale(0.9); }

.loader {
  width: 22px; height: 22px; border: 3px solid rgba(15, 23, 42, 0.2);
  border-bottom-color: var(--bg-dark); border-radius: 50%;
  display: inline-block; animation: rotation 1s linear infinite;
}
@keyframes rotation { 0% { transform: rotate(0deg); } 100% { transform: rotate(360deg); } }

.empty-state { text-align: center; opacity: 0.4; padding: 40px; border: 2px dashed var(--glass-border); border-radius: 20px; }
</style>