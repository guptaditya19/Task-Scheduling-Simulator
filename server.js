const express = require("express");
const cors = require("cors");
const bodyParser = require("body-parser");
const { exec } = require("child_process");
const fs = require("fs");

const app = express();
app.use(cors());
app.use(bodyParser.json());

// ================= SCHEDULER API =================
app.post("/scheduler", (req, res) => {
  try {
    fs.writeFileSync("input.json", JSON.stringify(req.body));

    exec('"C:\\Program Files\\nodejs\\node.exe" scheduler-logic.js', (error, stdout, stderr) => {
      if (error) {
        return res.status(500).json({ error: "Scheduler execution failed: " + stderr });
      }

      try {
        const result = JSON.parse(stdout);
        res.json(result);
      } catch (parseError) {
        res.status(500).json({ error: "Invalid scheduler output: " + parseError.message });
      }
    });

  } catch (err) {
    res.status(500).json({ error: "Scheduler request failed: " + err.message });
  }
});

// ================= DEADLOCK API - WAIT-FOR-GRAPH (WFG) =================
app.post("/deadlock", (req, res) => {
  try {
    // Read scheduler input
    let processes = [];
    try {
      if (fs.existsSync("input.json")) {
        const inputData = JSON.parse(fs.readFileSync("input.json", 'utf8'));
        processes = Array.isArray(inputData) ? inputData : inputData.processes || [];
      }
    } catch (e) {
      return res.status(400).json({ error: "Please run scheduler first" });
    }

    if (!processes || processes.length === 0) {
      return res.status(400).json({ error: "No scheduler data found" });
    }

    const n = processes.length;
    
    // Assign resources based on process characteristics
    // Each process gets resources based on its execution characteristics
    for (let i = 0; i < n; i++) {
      const burstTime = processes[i].burst || processes[i].burstTime || 5;
      const priority = processes[i].priority || 1;
      
      // Resources allocated to this process
      processes[i].allocatedResources = [];
      for (let r = 0; r < Math.max(1, Math.floor(burstTime / 5)); r++) {
        processes[i].allocatedResources.push(i * 10 + r);
      }
      
      // Resources needed by this process (creates potential waiting)
      processes[i].neededResources = [];
      const nextProcess = (i + 1) % n;
      for (let r = 0; r < Math.max(1, Math.floor(burstTime / 7)); r++) {
        const resourceId = nextProcess * 10 + r;
        if (!processes[i].allocatedResources.includes(resourceId)) {
          processes[i].neededResources.push(resourceId);
        }
      }
    }

    // Write data for deadlock-logic.js
    const deadlockInput = {
      processes: processes
    };

    fs.writeFileSync("deadlock_input.json", JSON.stringify(deadlockInput));

    // Execute WFG algorithm using JS implementation (deadlock-logic.js)
    exec('"C:\\Program Files\\nodejs\\node.exe" deadlock-logic.js', (error, stdout, stderr) => {
      if (error) {
        console.error("WFG Error:", stderr);
        return res.status(500).json({ error: "WFG Analysis failed: " + stderr });
      }

      try {
        const result = JSON.parse(stdout);
        res.json(result);
      } catch (parseError) {
        console.error("Parse Error:", parseError, "Output:", stdout);
        res.status(500).json({ error: "Invalid output: " + parseError.message });
      }
    });

  } catch (err) {
    res.status(500).json({ error: "Deadlock request error: " + err.message });
  }
});

app.listen(5000, () => {
  console.log("Backend running on port 5000");
});
