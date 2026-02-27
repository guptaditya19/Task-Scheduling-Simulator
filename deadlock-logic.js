const fs = require('fs');

try {
  const input = JSON.parse(fs.readFileSync('deadlock_input.json', 'utf8'));
  const processes = input.processes || [];
  const n = processes.length;

  if (n === 0) {
    console.log(JSON.stringify({
      deadlock: false,
      cycle: null,
      totalProcesses: 0,
      processesInCycle: 0,
      safeSequence: [],
      graphEdges: [],
      graphNodes: [],
      reason: 'No processes to analyze',
      details: {}
    }));
    process.exit(0);
  }

  // Build Wait-for-Graph (WFG)
  // Nodes = Processes (0 to n-1)
  // Edge Pi -> Pj means Pi is waiting for resources held by Pj
  const adjacencyList = {};
  const graphEdges = [];
  const graphNodes = [];

  // Initialize graph
  for (let i = 0; i < n; i++) {
    adjacencyList[i] = [];
    graphNodes.push({
      id: `P${i}`,
      label: `P${i}`,
      processId: i
    });
  }


  // Build WFG: Create edges based on resource dependencies
  for (let i = 0; i < n; i++) {
    const allocatedRes = processes[i].allocatedResources || [];
    const neededRes = processes[i].neededResources || [];

    // For each resource this process needs
    for (const resId of neededRes) {
      // Find which process holds this resource
      for (let j = 0; j < n; j++) {
        if (i !== j) {
          const otherAllocated = processes[j].allocatedResources || [];
          if (otherAllocated.includes(resId)) {
            // Add edge: i -> j (i waits for j)
            if (!adjacencyList[i].includes(j)) {
              adjacencyList[i].push(j);
              graphEdges.push({
                from: `P${i}`,
                to: `P${j}`
              });
            }
          }
        }
      }
    }
  }

  // Detect cycle using DFS - This is the correct way for WFG
  let cycle = null;
  const visited = new Array(n).fill(false);
  const recursionStack = new Array(n).fill(false);
  const parent = new Array(n).fill(-1);

  function hasCycleDFS(node, path) {
    visited[node] = true;
    recursionStack[node] = true;
    path.push(node);

    for (const neighbor of adjacencyList[node]) {
      if (!visited[neighbor]) {
        parent[neighbor] = node;
        const result = hasCycleDFS(neighbor, [...path]);
        if (result) return result;
      } else if (recursionStack[neighbor]) {
        // Found cycle
        const cycleStart = path.indexOf(neighbor);
        return path.slice(cycleStart).concat([neighbor]);
      }
    }

    recursionStack[node] = false;
    return null;
  }

  // Check for cycles
  for (let i = 0; i < n; i++) {
    if (!visited[i]) {
      const foundCycle = hasCycleDFS(i, []);
      if (foundCycle) {
        cycle = foundCycle;
        break;
      }
    }
  }

  const hasDeadlock = cycle !== null;

  // If no cycle, find safe sequence using topological sort
  let safeSequence = [];
  if (!hasDeadlock) {
    const inDegree = new Array(n).fill(0);
    for (let i = 0; i < n; i++) {
      for (const j of adjacencyList[i]) {
        inDegree[j]++;
      }
    }

    const queue = [];
    for (let i = 0; i < n; i++) {
      if (inDegree[i] === 0) {
        queue.push(i);
      }
    }

    while (queue.length > 0) {
      const node = queue.shift();
      safeSequence.push(`P${node}`);

      for (const neighbor of adjacencyList[node]) {
        inDegree[neighbor]--;
        if (inDegree[neighbor] === 0) {
          queue.push(neighbor);
        }
      }
    }
  }

  // Process details
  const details = {};
  for (let i = 0; i < n; i++) {
    details[`P${i}`] = {
      id: i,
      burstTime: processes[i].burstTime || 0,
      priority: processes[i].priority || 0,
      arrivalTime: processes[i].arrivalTime || 0,
      allocatedResources: processes[i].allocatedResources || [],
      neededResources: processes[i].neededResources || []
    };
  }

  // Format cycle for display
  const formattedCycle = cycle ? cycle.map(p => `P${p}`) : null;

  const result = {
    deadlock: hasDeadlock,
    cycle: formattedCycle,
    totalProcesses: n,
    processesInCycle: cycle ? cycle.length - 1 : 0,
    safeSequence: safeSequence,
    graphEdges: graphEdges,
    graphNodes: graphNodes,
    reason: hasDeadlock
      ? `⚠️ DEADLOCK DETECTED! Circular wait found: ${formattedCycle.join(' → ')}. These processes are mutually waiting for resources held by each other.`
      : `✅ NO DEADLOCK! Safe sequence: ${safeSequence.join(' → ')}. All processes can complete execution.`,
    details: details
  };

  console.log(JSON.stringify(result));
} catch (err) {
  console.log(JSON.stringify({
    deadlock: false,
    cycle: null,
    totalProcesses: 0,
    processesInCycle: 0,
    safeSequence: [],
    graphEdges: [],
    graphNodes: [],
    reason: 'Error: ' + err.message,
    details: {}
  }));
  process.exit(1);
}

