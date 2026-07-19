// Daily Attendance App Logic
document.addEventListener('DOMContentLoaded', () => {
    // Data Structure
    let attendanceData = JSON.parse(localStorage.getItem('attendanceData')) || {
        logs: [],
        accumulatedMinutes: 0
    };

    // Constants
    const SHIFT_END = "17:30";
    const CO_UNIT_MINUTES = 480; // 8 hours = 1 day

    // UI Elements
    const clockEl = document.getElementById('live-clock');
    const dateEl = document.getElementById('today-date');
    const punchBtn = document.getElementById('punch-btn');
    const punchText = document.getElementById('punch-text');
    const punchTimeDisplay = document.getElementById('punch-time');
    const statusEl = document.getElementById('status');
    const totalDaysEl = document.getElementById('total-days');
    const remainingHoursEl = document.getElementById('remaining-hours');
    const historyList = document.getElementById('history-list');

    // Live Clock
    setInterval(() => {
        const now = new Date();
        clockEl.textContent = now.toLocaleTimeString('en-US', { hour12: false });
        dateEl.textContent = now.toLocaleDateString('en-US', { weekday: 'long', year: 'numeric', month: 'long', day: 'numeric' });
        
        if (now.getDay() === 0) { // 0 is Sunday
            statusEl.textContent = "Today is Sunday (Weekly Off)! 🌴";
            statusEl.style.color = "#e67e22";
        }
    }, 1000);

    // Initial UI Sync
    updateStats();
    renderHistory();
    checkCurrentStatus();

    // Tabs Logic
    document.querySelectorAll('.tab-btn').forEach(btn => {
        btn.addEventListener('click', () => {
            document.querySelectorAll('.tab-btn').forEach(b => b.classList.remove('active'));
            document.querySelectorAll('.tab-content').forEach(c => c.classList.remove('active'));
            btn.classList.add('active');
            document.getElementById(btn.dataset.tab).classList.add('active');
        });
    });

    // Punch Logic
    punchBtn.addEventListener('click', () => {
        const now = new Date();
        const todayStr = now.toISOString().split('T')[0];
        const timeStr = now.toLocaleTimeString('en-US', { hour12: false, hour: '2-digit', minute: '2-digit' });

        let todayLog = attendanceData.logs.find(log => log.date === todayStr);

        if (!todayLog) {
            // PUNCH IN
            attendanceData.logs.push({
                date: todayStr,
                in: timeStr,
                out: null,
                otMinutes: 0
            });
            saveData();
            showStatus("Checked In at " + timeStr);
        } else if (todayLog.in && !todayLog.out) {
            // PUNCH OUT
            todayLog.out = timeStr;
            const ot = calculateOT(timeStr);
            todayLog.otMinutes = ot;
            attendanceData.accumulatedMinutes += ot;
            saveData();
            showStatus("Checked Out at " + timeStr + (ot > 0 ? " (OT: " + (ot/60).toFixed(1) + " hrs)" : ""));
        } else {
            alert("You have already completed attendance for today!");
        }
        
        checkCurrentStatus();
        updateStats();
        renderHistory();
    });

    function calculateOT(punchOutTime) {
        const [pOutH, pOutM] = punchOutTime.split(':').map(Number);
        const [sEndH, sEndM] = SHIFT_END.split(':').map(Number);

        const outMinutesTotal = pOutH * 60 + pOutM;
        const shiftEndMinutesTotal = sEndH * 60 + sEndM;

        if (outMinutesTotal > shiftEndMinutesTotal) {
            return outMinutesTotal - shiftEndMinutesTotal;
        }
        return 0;
    }

    function updateStats() {
        const totalMin = attendanceData.accumulatedMinutes;
        const days = Math.floor(totalMin / CO_UNIT_MINUTES);
        const remHours = (totalMin % CO_UNIT_MINUTES) / 60;

        totalDaysEl.textContent = days;
        remainingHoursEl.textContent = remHours.toFixed(1);
    }

    function checkCurrentStatus() {
        const todayStr = new Date().toISOString().split('T')[0];
        const todayLog = attendanceData.logs.find(log => log.date === todayStr);

        if (!todayLog) {
            punchText.textContent = "PUNCH IN";
            punchBtn.className = "punch-in";
            punchTimeDisplay.textContent = "--:--";
            statusEl.textContent = "Status: Not Checked In";
        } else if (todayLog.in && !todayLog.out) {
            punchText.textContent = "PUNCH OUT";
            punchBtn.className = "punch-out";
            punchTimeDisplay.textContent = "In: " + todayLog.in;
            statusEl.textContent = "Status: Working...";
        } else {
            punchText.textContent = "COMPLETED";
            punchBtn.style.opacity = "0.5";
            punchBtn.disabled = true;
            punchTimeDisplay.textContent = "Out: " + todayLog.out;
            statusEl.textContent = "Status: Day Finished";
        }
    }

    function renderHistory() {
        historyList.innerHTML = '';
        [...attendanceData.logs].reverse().forEach(log => {
            const li = document.createElement('li');
            li.className = 'history-item';
            const otText = log.otMinutes > 0 ? `<span class="history-ot">+${(log.otMinutes/60).toFixed(1)} hrs OT</span>` : '';
            li.innerHTML = `
                <div>
                    <div class="history-date">${log.date}</div>
                    <div style="font-size: 0.8rem; color: #666;">${log.in} - ${log.out || '--:--'}</div>
                </div>
                ${otText}
            `;
            historyList.appendChild(li);
        });
    }

    function showStatus(msg) {
        statusEl.textContent = "Status: " + msg;
    }

    function saveData() {
        localStorage.setItem('attendanceData', JSON.stringify(attendanceData));
    }

    // Reset Logic
    document.getElementById('reset-data').addEventListener('click', () => {
        if(confirm("Are you sure you want to delete all data?")) {
            localStorage.removeItem('attendanceData');
            location.reload();
        }
    });
});
