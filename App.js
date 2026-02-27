import React from "react";
import SchedulerPanel from "./components/SchedulerPanel";
import DeadlockPanel from "./components/DeadlockPanel";
import "./App.css";

function App() {
  return (
    <div className="app-container">
      <div className="app-header">
        <h1>🖥️ Task Scheduling Simulator</h1>
        <p className="header-subtitle">Explore CPU Scheduling & Deadlock Detection Algorithms</p>
      </div>
      <div className="app-content">
        <SchedulerPanel />
        <hr className="panel-separator" />
        <DeadlockPanel />
      </div>
      <footer className="app-footer">
        <p>© 2026 Task Scheduling Simulator | Advanced Operating Systems Education Platform | Tilak, Aditya, Saksham, Akash</p>
      </footer>
    </div>
  );
}

export default App;