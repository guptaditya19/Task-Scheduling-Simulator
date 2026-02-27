import React from "react";
import "./GanttChart.css";

function GanttChart({ gantt }) {
  const colors = [
    "gantt-bar-0",
    "gantt-bar-1",
    "gantt-bar-2",
    "gantt-bar-3",
    "gantt-bar-4",
    "gantt-bar-5",
    "gantt-bar-6",
    "gantt-bar-7"
  ];

  if (!gantt || gantt.length === 0) {
    return <div className="gantt-chart-container"><p>No Gantt data available</p></div>;
  }

  // Check if gantt is array of objects or primitives
  const isObjectFormat = typeof gantt[0] === 'object' && gantt[0] !== null;

  // Calculate total time
  const totalTime = isObjectFormat
    ? Math.max(...gantt.map(g => g.start + g.duration))
    : gantt.length;

  // Group by process
  const processGroups = {};
  let totalDuration = 0;

  if (isObjectFormat) {
    gantt.forEach(item => {
      if (!processGroups[item.process]) {
        processGroups[item.process] = [];
      }
      processGroups[item.process].push(item);
      totalDuration = Math.max(totalDuration, item.start + item.duration);
    });
  } else {
    gantt.forEach((id, index) => {
      if (!processGroups[id]) {
        processGroups[id] = 0;
      }
      processGroups[id]++;
      totalDuration++;
    });
  }

  const uniqueProcesses = Object.keys(processGroups).sort((a, b) => a - b);

  return (
    <div className="gantt-chart-container">
      <h4>Gantt Chart Timeline</h4>
      
      {isObjectFormat ? (
        <div className="gantt-timeline">
          <div className="timeline-header">
            <div className="timeline-label">Process</div>
            <div className="timeline-bars">
              {Array.from({ length: Math.ceil(totalDuration / 5) }, (_, i) => (
                <div key={i} className="time-marker">
                  {i * 5}
                </div>
              ))}
            </div>
          </div>
          
          {gantt.map((item, index) => (
            <div key={index} className="timeline-row">
              <div className="timeline-label">P{item.process}</div>
              <div className="timeline-bars" style={{ position: 'relative' }}>
                <div
                  className={`gantt-bar ${colors[item.process % colors.length]}`}
                  style={{
                    marginLeft: `${(item.start / totalDuration) * 100}%`,
                    width: `${(item.duration / totalDuration) * 100}%`
                  }}
                  title={`P${item.process}: ${item.duration} units`}
                >
                  P{item.process}
                </div>
              </div>
              <span className="duration-label">{item.start}-{item.start + item.duration}</span>
            </div>
          ))}
          
          <div className="timeline-footer">
            <div className="timeline-label">Time</div>
            <div className="timeline-bars">
              {Array.from({ length: Math.ceil(totalDuration / 5) + 1 }, (_, i) => (
                <span key={i} className="time-value">{i * 5}</span>
              ))}
            </div>
          </div>
        </div>
      ) : (
        <div className="gantt-bars">
          {gantt.map((id, index) => (
            <div
              key={index}
              className={`gantt-bar ${colors[id % colors.length]}`}
              title={`Process ${id}`}
            >
              P{id}
            </div>
          ))}
        </div>
      )}
      
      <div className="gantt-legend">
        <p>Process Legend:</p>
        <div className="legend-items">
          {uniqueProcesses.map((processId) => (
            <div key={processId} className="legend-item">
              <div className={`legend-color ${colors[processId % colors.length]}`}></div>
              <span className="legend-text">
                {isObjectFormat
                  ? `Process ${processId} (${processGroups[processId].reduce((sum, item) => sum + item.duration, 0)} units)`
                  : `Process ${processId} (${processGroups[processId]} units)`
                }
              </span>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}

export default GanttChart;
