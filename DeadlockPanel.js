import React, { useState } from "react";
import axios from "axios";
import "./DeadlockPanel.css";

function DeadlockPanel() {
  const [result, setResult] = useState(null);
  const [loading, setLoading] = useState(false);

  const runDeadlock = async () => {
    setLoading(true);
    try {
      // No body: backend will read scheduler `input.json` and build WFG
      const res = await axios.post("/deadlock");
      setResult(res.data);
    } catch (err) {
      alert("Error: " + (err.response?.data?.error || err.message));
    }
    setLoading(false);
  };

  const drawGraph = () => {
    if (!result || !result.graphNodes || !result.graphEdges) return null;
    
    const nodeRadius = 25;
    const canvasWidth = 600;
    const canvasHeight = 400;
    
    // Arrange nodes in a circle
    const nodePositions = {};
    const numNodes = result.graphNodes.length;
    result.graphNodes.forEach((node, index) => {
      const angle = (index / numNodes) * 2 * Math.PI;
      nodePositions[node.id] = {
        x: canvasWidth / 2 + 150 * Math.cos(angle),
        y: canvasHeight / 2 + 150 * Math.sin(angle)
      };
    });

    return (
      <svg width={canvasWidth} height={canvasHeight} className="wfg-graph">
        {/* Draw edges */}
        {result.graphEdges.map((edge, idx) => {
          const from = nodePositions[edge.from];
          const to = nodePositions[edge.to];
          return (
            <g key={`edge-${idx}`}>
              <line
                x1={from.x}
                y1={from.y}
                x2={to.x}
                y2={to.y}
                className="graph-edge"
              />
              {/* Arrow head */}
              <polygon
                points={`${to.x},${to.y} ${to.x - 8},${to.y - 5} ${to.x - 8},${to.y + 5}`}
                className="arrow-head"
              />
            </g>
          );
        })}
        
        {/* Draw nodes */}
        {result.graphNodes.map((node) => {
          const pos = nodePositions[node.id];
          const isInCycle = result.cycle && result.cycle.includes(node.id);
          return (
            <g key={`node-${node.id}`}>
              <circle
                cx={pos.x}
                cy={pos.y}
                r={nodeRadius}
                className={`graph-node ${isInCycle ? 'cycle-node' : ''}`}
              />
              <text
                x={pos.x}
                y={pos.y}
                textAnchor="middle"
                dy="0.3em"
                className="node-label"
              >
                {node.label}
              </text>
            </g>
          );
        })}
      </svg>
    );
  };

  return (
    <div className="deadlock-panel">
      <h2>Wait-for-Graph (WFG) - Deadlock Detection</h2>

      <div className="deadlock-info-cards">
        <div className="info-card">
          <h4>📊 What is it?</h4>
          <p>A deadlock detection method that uses a directed graph to represent resource wait relationships between processes.</p>
        </div>
        <div className="info-card">
          <h4>🔗 How it works?</h4>
          <p>Creates nodes for each process and edges showing which process waits for resources held by another. A cycle indicates deadlock.</p>
        </div>
        <div className="info-card">
          <h4>⚠️ Why use it?</h4>
          <p>Simple visualization, quickly detects deadlock cycles, helps identify blocked processes and circular dependencies.</p>
        </div>
      </div>

      <div className="deadlock-content">
        <p className="deadlock-description">
          Define processes with their allocated and needed resources to detect deadlock using Wait-for-Graph algorithm.
        </p>

        <button 
          className="deadlock-button" 
          onClick={runDeadlock}
          disabled={loading}
        >
          {loading ? "⏳ Analyzing..." : "🔍 Check System Deadlock"}
        </button>

        {result && (
          <div className="result-container">
            <h3>📊 Wait-for-Graph Analysis</h3>
            
            <div className="graph-section">
              <h4>Process Dependency Graph</h4>
              <div className="graph-container">
                {drawGraph()}
              </div>
              <p className="graph-legend">
                <span className="legend-safe">● No Cycle = No Deadlock</span>
                <span className="legend-unsafe">● Cycle = Deadlock Detected</span>
              </p>
            </div>
            
            <div className="result-grid">
              <div className="result-item">
                <div className={`safe-state ${result.deadlock ? 'no' : 'yes'}`}>
                  {result.deadlock ? '🔴 DEADLOCK DETECTED' : '🟢 NO DEADLOCK'}
                </div>
                <p><span className="result-label">Status:</span> {result.deadlock ? 'Circular wait exists' : 'System is safe'}</p>
              </div>

              <div className="result-item">
                <p><span className="result-label">Total Processes:</span> {result.totalProcesses}</p>
                <p><span className="result-label">Processes in Cycle:</span> {result.processesInCycle || 0}</p>
              </div>
            </div>

            {result.deadlock && result.cycle && (
              <div className="cycle-display">
                <p>🔴 Deadlock Cycle:</p>
                <div className="cycle-items">
                  {result.cycle.map((processId, index) => (
                    <React.Fragment key={index}>
                      <div className="cycle-item">{processId}</div>
                      {index < result.cycle.length - 1 && <div className="arrow">→</div>}
                    </React.Fragment>
                  ))}
                </div>
              </div>
            )}

            {!result.deadlock && result.safeSequence && (
              <div className="sequence-display">
                <p>🟢 Safe Execution Sequence:</p>
                <div className="sequence-items">
                  {result.safeSequence.map((processId, index) => (
                    <React.Fragment key={index}>
                      <div className="sequence-item">{processId}</div>
                      {index < result.safeSequence.length - 1 && <div className="arrow">→</div>}
                    </React.Fragment>
                  ))}
                </div>
              </div>
            )}

            <div className="algorithm-explanation">
              <h4>📚 Analysis Results:</h4>
              <p style={{ color: '#555', marginBottom: '15px', fontSize: '1.05em' }}>
                {result.reason}
              </p>
              <ul>
                <li><strong>Algorithm:</strong> Wait-for-Graph (WFG) - Cycle Detection</li>
                <li><strong>Detection Method:</strong> Depth-First Search (DFS) for cycle detection</li>
                <li>
                  {result.deadlock 
                    ? `If a cycle exists in the wait-for-graph, deadlock is inevitable.` 
                    : `No cycles found. All processes can complete without waiting infinitely.`}
                </li>
                <li>
                  Nodes represent processes, edges represent wait relationships. If Pi → Pj, then Pi waits for resources held by Pj.
                </li>
              </ul>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}

export default DeadlockPanel;
