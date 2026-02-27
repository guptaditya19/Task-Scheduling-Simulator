#include <bits/stdc++.h>
#include <nlohmann/json.hpp> // use system-installed single-header JSON library

using namespace std;
using json = nlohmann::json;

struct Process {
    int id;
    int arrival;
    int burst;
    int priority;
    int remaining;
    int completion = 0;
    int waiting = 0;
    int turnaround = 0;
};

int main() {
    ifstream file("input.json");
    json input;
    file >> input;

    string algo = input["algorithm"];
    int tq = input.value("timeQuantum", 2);

    vector<Process> processes;
    int n = input["processes"].size();

    for(int i = 0; i < n; i++) {
        Process p;
        p.id = i;
        p.arrival = input["processes"][i]["arrival"];
        p.burst = input["processes"][i]["burst"];
        p.priority = input["processes"][i].value("priority", 0);
        p.remaining = p.burst;
        processes.push_back(p);
    }

    sort(processes.begin(), processes.end(),
         [](Process &a, Process &b){
            return a.arrival < b.arrival;
         });

    int time = 0, completed = 0;
    vector<int> gantt;

    // ================= FCFS =================
    if(algo == "FCFS") {
        for(auto &p : processes) {
            if(time < p.arrival) time = p.arrival;
            p.waiting = time - p.arrival;
            time += p.burst;
            p.completion = time;
            p.turnaround = p.completion - p.arrival;
            gantt.push_back(p.id);
        }
    }

    // ================= SJF =================
    else if(algo == "SJF") {
        auto cmp = [](Process* a, Process* b){
            return a->burst > b->burst;
        };
        priority_queue<Process*, vector<Process*>, decltype(cmp)> pq(cmp);
        int i = 0;

        while(completed < n) {
            while(i < n && processes[i].arrival <= time)
                pq.push(&processes[i++]);

            if(pq.empty()) { time++; continue; }

            Process* p = pq.top(); pq.pop();
            p->waiting = time - p->arrival;
            time += p->burst;
            p->completion = time;
            p->turnaround = p->completion - p->arrival;
            gantt.push_back(p->id);
            completed++;
        }
    }

    // ================= SRTF =================
    else if(algo == "SRTF") {
        auto cmp = [](Process* a, Process* b){
            return a->remaining > b->remaining;
        };
        priority_queue<Process*, vector<Process*>, decltype(cmp)> pq(cmp);
        int i = 0;

        while(completed < n) {
            while(i < n && processes[i].arrival <= time)
                pq.push(&processes[i++]);

            if(pq.empty()) { time++; continue; }

            Process* p = pq.top(); pq.pop();
            p->remaining--;
            gantt.push_back(p->id);
            time++;

            if(p->remaining == 0) {
                p->completion = time;
                p->turnaround = p->completion - p->arrival;
                p->waiting = p->turnaround - p->burst;
                completed++;
            } else {
                pq.push(p);
            }
        }
    }

    // ================= PRIORITY =================
    else if(algo == "PRIORITY") {
        auto cmp = [](Process* a, Process* b){
            return a->priority > b->priority;
        };
        priority_queue<Process*, vector<Process*>, decltype(cmp)> pq(cmp);
        int i = 0;

        while(completed < n) {
            while(i < n && processes[i].arrival <= time)
                pq.push(&processes[i++]);

            if(pq.empty()) { time++; continue; }

            Process* p = pq.top(); pq.pop();
            p->waiting = time - p->arrival;
            time += p->burst;
            p->completion = time;
            p->turnaround = p->completion - p->arrival;
            gantt.push_back(p->id);
            completed++;
        }
    }

    // ================= ROUND ROBIN =================
    else if(algo == "RR") {
        queue<Process*> q;
        int i = 0;

        while(completed < n) {
            while(i < n && processes[i].arrival <= time)
                q.push(&processes[i++]);

            if(q.empty()) { time++; continue; }

            Process* p = q.front(); q.pop();
            int exec = min(tq, p->remaining);

            for(int t = 0; t < exec; t++)
                gantt.push_back(p->id);

            p->remaining -= exec;
            time += exec;

            while(i < n && processes[i].arrival <= time)
                q.push(&processes[i++]);

            if(p->remaining > 0)
                q.push(p);
            else {
                p->completion = time;
                p->turnaround = p->completion - p->arrival;
                p->waiting = p->turnaround - p->burst;
                completed++;
            }
        }
    }

    double avgW = 0, avgT = 0;
    json output;

    for(auto &p : processes) {
        avgW += p.waiting;
        avgT += p.turnaround;
        output["processes"].push_back({
            {"id", p.id},
            {"waiting", p.waiting},
            {"turnaround", p.turnaround}
        });
    }

    output["avgWaiting"] = avgW / n;
    output["avgTurnaround"] = avgT / n;
    output["gantt"] = gantt;

    cout << output.dump();
}