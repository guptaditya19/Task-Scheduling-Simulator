const fs = require('fs');

try {
  const input = JSON.parse(fs.readFileSync('input.json', 'utf8'));

  const algo = input.algorithm || 'FCFS';
  const tq = parseInt(input.timeQuantum) || 2;
  
  const processes = input.processes.map((p, i) => ({
    id: i,
    arrival: parseInt(p.arrival) || 0,
    burst: parseInt(p.burst) || 1,
    priority: parseInt(p.priority) || 1,
    remaining: parseInt(p.burst) || 1,
    completion: 0,
    waiting: 0,
    turnaround: 0,
    startTime: 0,
    burstTime: parseInt(p.burst) || 1,
    arrivalTime: parseInt(p.arrival) || 0,
    priorityValue: parseInt(p.priority) || 1
  }));

  let gantt = [];
  let time = 0;

  // ================= FCFS (First Come First Served) =================
  if (algo === 'FCFS') {
    const queue = [...processes].sort((a, b) => a.arrival - b.arrival);
    
    for (const p of queue) {
      if (time < p.arrival) {
        time = p.arrival;
      }
      p.startTime = time;
      gantt.push({ process: p.id, start: time, duration: p.burst });
      time += p.burst;
      p.completion = time;
      p.turnaround = p.completion - p.arrival;
      p.waiting = p.turnaround - p.burst;
    }
  }

  // ================= SJF (Shortest Job First - Non-Preemptive) =================
  else if (algo === 'SJF') {
    const queue = [...processes].sort((a, b) => a.arrival - b.arrival);
    const done = new Set();
    
    while (done.size < queue.length) {
      const ready = queue.filter(p => p.arrival <= time && !done.has(p.id));
      
      if (ready.length === 0) {
        // No process ready, jump to next arrival
        const nextProcess = queue.find(p => !done.has(p.id));
        time = nextProcess.arrival;
        continue;
      }
      
      // Select process with shortest burst time
      const p = ready.reduce((min, curr) => curr.burst < min.burst ? curr : min);
      p.startTime = time;
      gantt.push({ process: p.id, start: time, duration: p.burst });
      time += p.burst;
      p.completion = time;
      p.turnaround = p.completion - p.arrival;
      p.waiting = p.turnaround - p.burst;
      done.add(p.id);
    }
  }

  // ================= SRTF (Shortest Remaining Time First - Preemptive) =================
  else if (algo === 'SRTF') {
    const queue = [...processes].sort((a, b) => a.arrival - b.arrival);
    const done = new Set();
    let currentProcess = null;
    let lastStart = 0;

    while (done.size < queue.length) {
      const ready = queue.filter(p => p.arrival <= time && !done.has(p.id));

      if (ready.length === 0) {
        if (currentProcess && currentProcess.remaining > 0) {
          time += currentProcess.remaining;
          gantt.push({ process: currentProcess.id, start: lastStart, duration: currentProcess.remaining });
          currentProcess.completion = time;
          currentProcess.turnaround = currentProcess.completion - currentProcess.arrival;
          currentProcess.waiting = currentProcess.turnaround - currentProcess.burst;
          done.add(currentProcess.id);
          currentProcess = null;
        } else {
          const nextProcess = queue.find(p => !done.has(p.id));
          if (nextProcess) {
            time = nextProcess.arrival;
            currentProcess = null;
          }
        }
        continue;
      }

      // Find process with shortest remaining time
      const nextProcess = ready.reduce((min, curr) => 
        curr.remaining < min.remaining ? curr : min
      );

      if (currentProcess && currentProcess.id !== nextProcess.id && currentProcess.remaining > 0) {
        // Context switch
        gantt.push({ process: currentProcess.id, start: lastStart, duration: time - lastStart });
      }

      currentProcess = nextProcess;
      lastStart = time;
      time += 1; // Execute for 1 unit

      if (currentProcess.remaining > 0) {
        currentProcess.remaining -= 1;
      }

      if (currentProcess.remaining === 0) {
        currentProcess.completion = time;
        currentProcess.turnaround = currentProcess.completion - currentProcess.arrival;
        currentProcess.waiting = currentProcess.turnaround - currentProcess.burst;
        done.add(currentProcess.id);
        currentProcess = null;
      }
    }
  }

  // ================= PRIORITY (Non-Preemptive) =================
  else if (algo === 'PRIORITY') {
    const queue = [...processes].sort((a, b) => a.arrival - b.arrival);
    const done = new Set();
    
    while (done.size < queue.length) {
      const ready = queue.filter(p => p.arrival <= time && !done.has(p.id));
      
      if (ready.length === 0) {
        const nextProcess = queue.find(p => !done.has(p.id));
        time = nextProcess.arrival;
        continue;
      }
      
      // Lower priority number = higher priority
      const p = ready.reduce((min, curr) => curr.priority < min.priority ? curr : min);
      p.startTime = time;
      gantt.push({ process: p.id, start: time, duration: p.burst });
      time += p.burst;
      p.completion = time;
      p.turnaround = p.completion - p.arrival;
      p.waiting = p.turnaround - p.burst;
      done.add(p.id);
    }
  }

  // ================= RR (Round Robin - Preemptive) =================
  else if (algo === 'RR') {
    const queue = [...processes].sort((a, b) => a.arrival - b.arrival);
    const readyQueue = [];
    let processIndex = 0;
    let lastStart = time;

    while (queue.some(p => p.remaining > 0)) {
      // Add newly arrived processes
      while (processIndex < queue.length && queue[processIndex].arrival <= time) {
        if (!readyQueue.includes(queue[processIndex].id)) {
          readyQueue.push(queue[processIndex].id);
        }
        processIndex++;
      }

      if (readyQueue.length === 0) {
        // No ready process, move time to next arrival
        time = queue.find(p => p.remaining > 0).arrival;
        lastStart = time;
        continue;
      }

      const processId = readyQueue.shift();
      const p = queue[processId];

      if (p.remaining <= 0) continue;

      const executeTime = Math.min(tq, p.remaining);
      gantt.push({ process: p.id, start: time, duration: executeTime });
      time += executeTime;
      p.remaining -= executeTime;

      if (p.remaining > 0) {
        // Add back to queue if time remaining
        readyQueue.push(processId);
        // Check for new arrivals
        while (processIndex < queue.length && queue[processIndex].arrival <= time) {
          if (!readyQueue.includes(queue[processIndex].id)) {
            readyQueue.push(queue[processIndex].id);
          }
          processIndex++;
        }
      } else {
        // Process completed
        p.completion = time;
        p.turnaround = p.completion - p.arrival;
        p.waiting = p.turnaround - p.burst;
      }
    }
  }

  // Calculate averages
  const avgWaiting = processes.reduce((a, b) => a + b.waiting, 0) / processes.length;
  const avgTurnaround = processes.reduce((a, b) => a + b.turnaround, 0) / processes.length;

  const output = {
    algorithm: algo,
    gantt: gantt,
    avgWaiting: parseFloat(avgWaiting.toFixed(2)),
    avgTurnaround: parseFloat(avgTurnaround.toFixed(2)),
    processes: processes.map(p => ({
      id: p.id,
      arrival: p.arrival,
      burst: p.burst,
      priority: p.priority,
      completion: p.completion,
      waiting: parseFloat(p.waiting.toFixed(2)),
      turnaround: parseFloat(p.turnaround.toFixed(2))
    }))
  };

  console.log(JSON.stringify(output));
} catch (err) {
  console.log(JSON.stringify({
    algorithm: 'ERROR',
    gantt: [],
    avgWaiting: 0,
    avgTurnaround: 0,
    error: err.message,
    processes: []
  }));
  process.exit(1);
}
