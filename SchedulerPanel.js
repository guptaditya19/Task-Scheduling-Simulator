import React, { useState } from "react";
import axios from "axios";
import GanttChart from "./GanttChart";
import "./SchedulerPanel.css";

function SchedulerPanel() {
  const [algorithm, setAlgorithm] = useState("FCFS");
  const [timeQuantum, setTimeQuantum] = useState(2);
  const [processes, setProcesses] = useState([
    { arrival: 0, burst: 5, priority: 1 }
  ]);
  const [result, setResult] = useState(null);

  const addProcess = () => {
    setProcesses([...processes, { arrival: 0, burst: 1, priority: 1 }]);
  };

  const updateProcess = (index, field, value) => {
    const updated = [...processes];
    updated[index][field] = field === "arrival" || field === "burst" || field === "priority"
      ? Number(value)
      : value;
    setProcesses(updated);
  };

  const removeProcess = (index) => {
    if (processes.length > 1) {
      const updated = processes.filter((_, i) => i !== index);
      setProcesses(updated);
    }
  };

  const runSimulation = async () => {
    // Validate processes
    if (processes.length === 0) {
      alert("Please add at least one process");
      return;
    }

    const validProcesses = processes.every(p => 
      p.arrival >= 0 && p.burst > 0 && p.priority > 0
    );

    if (!validProcesses) {
      alert("Please ensure all processes have valid values (Arrival >= 0, Burst > 0, Priority > 0)");
      return;
    }

    try {
      const payload = {
        algorithm: algorithm,
        timeQuantum: algorithm === "RR" ? parseInt(timeQuantum) : 2,
        processes: processes.map(p => ({
          arrival: parseInt(p.arrival),
          burst: parseInt(p.burst),
          priority: parseInt(p.priority)
        }))
      };

      const res = await axios.post("/scheduler", payload);
      setResult(res.data);
    } catch (err) {
      alert("Error: " + (err.response?.data?.error || err.message));
    }
  };

  return (
    <div className="scheduler-panel">
      <h2>CPU Scheduling</h2>

      <div className="scheduler-controls">
        <div className="control-group">
          <div>
            <label>Algorithm</label>
            <select value={algorithm} onChange={e => setAlgorithm(e.target.value)}>
              <option>FCFS</option>
              <option>SJF</option>
              <option>SRTF</option>
              <option>PRIORITY</option>
              <option>RR</option>
            </select>
          </div>

          {algorithm === "RR" && (
            <div>
              <label>Time Quantum</label>
              <input
                type="number"
                value={timeQuantum}
                onChange={e => setTimeQuantum(e.target.value)}
                min="1"
              />
            </div>
          )}
        </div>
      </div>

      <div className="processes-section">
        <h3>Processes</h3>

        {processes.map((p, index) => (
          <div key={index} className="process-item">
            <div className="process-input-group">
              <label>Arrival Time</label>
              <input
                type="number"
                value={p.arrival}
                onChange={e => updateProcess(index, "arrival", e.target.value)}
                min="0"
              />
            </div>
            <div className="process-input-group">
              <label>Burst Time</label>
              <input
                type="number"
                value={p.burst}
                onChange={e => updateProcess(index, "burst", e.target.value)}
                min="1"
              />
            </div>
            <div className="process-input-group">
              <label>Priority</label>
              <input
                type="number"
                value={p.priority}
                onChange={e => updateProcess(index, "priority", e.target.value)}
                min="1"
              />
            </div>
            <button 
              className="btn btn-delete" 
              onClick={() => removeProcess(index)}
              disabled={processes.length === 1}
            >
              ✕ Delete
            </button>
          </div>
        ))}

        <div className="button-group">
          <button className="btn btn-add" onClick={addProcess}>+ Add Process</button>
          <button className="btn btn-run" onClick={runSimulation}>▶ Run Simulation</button>
        </div>
      </div>

      {result && (
        <div className="results-section">
          <h3>Simulation Results</h3>
          <div className="result-stats">
            <div className="stat-card">
              <p>Average Waiting Time</p>
              <div className="stat-value">{result.avgWaiting} units</div>
            </div>
            <div className="stat-card">
              <p>Average Turnaround Time</p>
              <div className="stat-value">{result.avgTurnaround} units</div>
            </div>
          </div>
          <GanttChart gantt={result.gantt} />
        </div>
      )}
    </div>
  );
}

export default SchedulerPanel;